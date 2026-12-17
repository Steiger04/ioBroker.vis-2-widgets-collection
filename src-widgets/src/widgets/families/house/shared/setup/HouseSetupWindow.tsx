/**
 * The window „Haus einrichten“ (ADR-0038, ADR-0147): the device list of the installation on the left, a house
 * widget on the working copy on the right.
 *
 * @module widgets/families/house/shared/setup/HouseSetupWindow
 * @remarks
 * Loaded by the button in the attributes, never by a widget on the canvas. It is mounted while it is open, so every
 * opening reads what is stored. The state of the session is {@link useHouseSetup}'s; this is the window around it.
 * The editor's theme holds for everything but the widget in the preview.
 *
 * The Gerätesuche takes the place of the cards. What is ticked there shows in the preview, but belongs to the
 * working copy only once it is taken over; until then „Anwenden“ waits, so nothing seen is left out of what is stored.
 *
 * A list of a newer version of the adapter can be looked at, not changed: applying would drop what this version
 * does not know.
 */
import CloseIcon from '@mui/icons-material/Close';
import RestoreIcon from '@mui/icons-material/CloseFullscreen';
import MaximizeIcon from '@mui/icons-material/OpenInFull';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    ThemeProvider,
    Tooltip,
    Typography,
} from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useCallback, useId, useMemo, useState, type ReactElement, type ReactNode } from 'react';

import ConfirmDiscardDialog from '@/core/ui/ConfirmDiscardDialog';
import { InfoBox } from '@/core/ui/controls';
import DraftRestoredNote from '@/core/ui/DraftRestoredNote';
import EditorHistoryButtons from '@/core/ui/EditorHistoryButtons';
import { translate } from '@/core/util/translate';
import { useEditorHistoryKeys } from '@/core/util/useEditorHistory';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { HOUSE_STATE_ID } from '../deviceList';
import type { StoreFailure } from '../deviceListWriter';
import BuildingCard from './BuildingCard';
import { isBound } from './deviceKinds';
import GardenCard from './GardenCard';
import HousePreview from './HousePreview';
import RoomsCard, { NO_ROOM, type RoomsPlace } from './RoomsCard';
import { withPlacesByName } from './placement';
import SearchPanel from './SearchPanel';
import { useDeviceSearch } from './useDeviceSearch';
import { useHouseSetup, type HouseSetup } from './useHouseSetup';
import { useOfferedRooms } from './useOfferedRooms';
import { usePlaceChoice } from './usePlaceChoice';
import WeatherCard from './WeatherCard';

/** The key of what is said of each failure (literal keys, complete by type). */
const FAILURES: Readonly<Record<StoreFailure, string>> = {
    denied: 'house_setup_denied',
    disconnected: 'house_setup_disconnected',
    noAnswer: 'house_setup_no_answer',
    failed: 'house_setup_failed',
};

/** What is to know of the stored list before it is changed. */
function storedNotes({ basis }: HouseSetup): readonly string[] {
    if (basis?.kind === 'unreadable') {
        return [translate('house_setup_unreadable', HOUSE_STATE_ID)];
    }
    return basis?.kind === 'list' && !basis.newer && basis.dropped > 0
        ? [countedText('house_setup_dropped', basis.dropped, hostLanguage())]
        : [];
}

/** Props of {@link HouseSetupWindow}. */
export interface HouseSetupWindowProps {
    /** The host's connection. */
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** Closes the window; asked for what was not stored by then. */
    readonly onClose: () => void;
}

/**
 * The window.
 *
 * @param props - Component props, see {@link HouseSetupWindowProps}.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.onClose - Closes it.
 * @returns The window.
 */
export default function HouseSetupWindow({ connection, theme, onClose }: HouseSetupWindowProps): ReactElement {
    const session = useHouseSetup(connection);
    const { basis, list, history, changed, newer, conflict, storing, failure, edit } = session;
    const offered = useOfferedRooms(connection);
    const [asking, setAsking] = useState(false);
    const [maximized, setMaximized] = useState(false);
    const [roomsOpen, setRoomsOpen] = useState(true);
    const [place, setPlace] = useState<RoomsPlace>({});
    const search = useDeviceSearch(connection, history.present);
    const searching = search.progress !== undefined;
    const pending = (search.view?.chosen ?? 0) > 0;
    const [searched, setSearched] = useState(false);
    const titleId = useId();
    useEditorHistoryKeys(history, !asking && !storing);

    const found = search.view?.list;
    const shown = useMemo(() => (found ? withPlacesByName(found, hostLanguage()) : list), [found, list]);
    const house = useMemo(() => ({ kind: 'list' as const, list: shown, newer, dropped: 0 }), [shown, newer]);
    // A list that failed, or one of a newer version, is not to be changed here; during a search the finds stand there.
    const editable = !!basis && basis.kind !== 'failed' && !(newer && !changed) && !searching;
    const choosing = usePlaceChoice({ list, offered, open: roomsOpen ? place.room : undefined, edit });
    const unbound = list.devices.filter(device => !isBound(device));

    const close = (): void => {
        session.forget();
        onClose();
    };
    const requestClose = (): void => {
        if (storing) {
            return;
        }
        if (changed || search.touched) {
            setAsking(true);
        } else {
            close();
        }
    };
    const apply = async (): Promise<void> => {
        if (await session.apply()) {
            close();
        }
    };
    const showFirstUnbound = (): void => {
        const [device] = unbound;
        search.close();
        setRoomsOpen(true);
        setPlace({
            room: list.rooms.some(({ id }) => id === device.room) ? device.room : NO_ROOM,
            device: device.id,
            focus: true,
        });
    };
    const showRoom = useCallback((room: string) => {
        setRoomsOpen(true);
        setPlace({ room, show: true });
    }, []);

    const startSearch = (): void => {
        search.start();
        setSearched(true);
        // Coming back, the focus goes to the button of the search and stays there.
        setPlace(({ room, device }) => ({ room, device }));
    };
    const takeFinds = (): void => {
        if (found) {
            edit(() => found);
        }
        setRoomsOpen(true);
        search.close();
    };

    const notice = (text: string, actions?: ReactNode): ReactElement => (
        <Alert
            severity="warning"
            action={actions}
            sx={{ borderRadius: 0, flexShrink: 0 }}
        >
            {text}
        </Alert>
    );
    const reloadButton = (
        <Button
            color="inherit"
            size="small"
            onClick={session.reload}
        >
            {translate('house_setup_reload')}
        </Button>
    );
    const maximizeLabel = translate(maximized ? 'echarts_editor_restore' : 'echarts_editor_maximize');

    return (
        <ThemeProvider theme={theme}>
            <Dialog
                open
                onClose={requestClose}
                maxWidth={false}
                fullScreen={maximized}
                aria-labelledby={titleId}
                slotProps={{
                    paper: {
                        sx: maximized
                            ? undefined
                            : { width: 'min(1360px, calc(100% - 64px))', height: 'min(836px, calc(100% - 64px))' },
                    },
                }}
            >
                <DialogTitle
                    component="div"
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 1.5, px: 2.5 }}
                >
                    <Typography
                        id={titleId}
                        component="h2"
                        variant="subtitle2"
                        noWrap
                    >
                        {translate('house_setup')}
                    </Typography>
                    <Chip
                        size="small"
                        variant="outlined"
                        label={translate('house_setup_for_all')}
                    />
                    {changed && (
                        <Tooltip title={translate('theme_studio_dirty')}>
                            <Box
                                role="img"
                                aria-label={translate('theme_studio_dirty')}
                                sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    bgcolor: 'warning.main',
                                    flexShrink: 0,
                                }}
                            />
                        </Tooltip>
                    )}
                    <Box sx={{ flex: 1 }} />
                    <EditorHistoryButtons
                        canUndo={history.canUndo && !storing}
                        canRedo={history.canRedo && !storing}
                        onUndo={history.undo}
                        onRedo={history.redo}
                        size="small"
                        sx={{ color: 'text.secondary' }}
                    />
                    <IconButton
                        size="small"
                        onClick={() => setMaximized(now => !now)}
                        aria-label={maximizeLabel}
                        title={maximizeLabel}
                        sx={{ color: 'text.secondary' }}
                    >
                        {maximized ? <RestoreIcon fontSize="small" /> : <MaximizeIcon fontSize="small" />}
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={requestClose}
                        aria-label={translate('echarts_editor_close')}
                        title={translate('echarts_editor_close')}
                        sx={{ color: 'text.secondary' }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>
                <DialogContent
                    dividers
                    sx={{ p: 0, display: 'flex', flexDirection: 'column' }}
                >
                    <DraftRestoredNote restored={session.restored} />
                    {newer && notice(translate('house_setup_newer'), changed && reloadButton)}
                    {conflict &&
                        !newer &&
                        notice(
                            translate('house_setup_changed'),
                            <>
                                {reloadButton}
                                <Button
                                    color="inherit"
                                    size="small"
                                    disabled={storing || pending}
                                    onClick={() => void apply()}
                                >
                                    {translate('house_setup_overwrite')}
                                </Button>
                            </>,
                        )}
                    {failure && notice(translate(FAILURES[failure], HOUSE_STATE_ID))}
                    {basis?.kind === 'failed' &&
                        notice(`${translate('house_liste_nicht_lesbar')}. ${translate('house_liste_nicht_geliefert')}`)}
                    <Box
                        inert={storing}
                        sx={{
                            flex: 1,
                            minHeight: 0,
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            overflow: { md: 'hidden' },
                        }}
                    >
                        <Box
                            data-house-rail=""
                            sx={{
                                width: { md: 480 },
                                flexShrink: 0,
                                boxSizing: 'border-box',
                                ...(searching
                                    ? { display: 'flex', flexDirection: 'column' }
                                    : { p: 2, overflowY: { md: 'auto' } }),
                                borderRight: { md: 1 },
                                borderColor: { md: 'divider' },
                            }}
                        >
                            {!basis && (
                                <CircularProgress
                                    size={24}
                                    aria-label={translate('house_wird_gelesen')}
                                />
                            )}
                            {searching && (
                                <SearchPanel
                                    search={search}
                                    onTake={takeFinds}
                                    onBack={search.close}
                                />
                            )}
                            {editable && (
                                <>
                                    {storedNotes(session).map(note => (
                                        <Box
                                            key={note}
                                            sx={{ mb: 1.5 }}
                                        >
                                            <InfoBox
                                                tone="warning"
                                                text={note}
                                            />
                                        </Box>
                                    ))}
                                    <BuildingCard
                                        list={list}
                                        edit={edit}
                                    />
                                    <RoomsCard
                                        list={list}
                                        edit={edit}
                                        offered={offered}
                                        connection={connection}
                                        theme={theme}
                                        place={place}
                                        onPlace={setPlace}
                                        expanded={roomsOpen}
                                        onExpandedChange={setRoomsOpen}
                                        onSearch={startSearch}
                                        searched={searched}
                                    />
                                    <GardenCard
                                        list={list}
                                        edit={edit}
                                    />
                                    <WeatherCard
                                        list={list}
                                        edit={edit}
                                        connection={connection}
                                        theme={theme}
                                    />
                                    <InfoBox text={translate('house_setup_scope')} />
                                </>
                            )}
                        </Box>
                        <Box
                            sx={{
                                flex: 1,
                                minWidth: 0,
                                boxSizing: 'border-box',
                                p: 2,
                                bgcolor: 'action.hover',
                                display: 'flex',
                                flexDirection: 'column',
                            }}
                        >
                            {basis && basis.kind !== 'failed' && (
                                <HousePreview
                                    connection={connection}
                                    theme={theme}
                                    house={house}
                                    room={place.room}
                                    {...(editable ? { onRoom: showRoom, ...choosing } : undefined)}
                                    {...(search.view && { note: translate('house_setup_search_preview') })}
                                />
                            )}
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{ px: 2.5, py: 1.5 }}>
                    <Button
                        color="inherit"
                        disabled={!changed || storing}
                        onClick={session.reset}
                    >
                        {translate('echarts_editor_reset')}
                    </Button>
                    {unbound.length > 0 && (
                        <Button
                            color="warning"
                            onClick={showFirstUnbound}
                            sx={{ textTransform: 'none' }}
                        >
                            {countedText('house_setup_without_data_point', unbound.length, hostLanguage())}
                        </Button>
                    )}
                    <Box sx={{ flex: 1 }} />
                    {(changed || pending) && (
                        <Typography
                            variant="caption"
                            color="textSecondary"
                            noWrap
                        >
                            {translate(pending ? 'house_setup_take_first' : 'house_setup_takes_effect')}
                        </Typography>
                    )}
                    <Button
                        color="inherit"
                        disabled={storing}
                        onClick={requestClose}
                    >
                        {translate('echarts_editor_cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        disabled={!changed || conflict || newer || pending}
                        loading={storing}
                        onClick={() => void apply()}
                    >
                        {translate('echarts_editor_apply')}
                    </Button>
                </DialogActions>
            </Dialog>
            <ConfirmDiscardDialog
                open={asking}
                text={translate('house_setup_discard')}
                onCancel={() => setAsking(false)}
                onConfirm={() => {
                    setAsking(false);
                    close();
                }}
            />
        </ThemeProvider>
    );
}
