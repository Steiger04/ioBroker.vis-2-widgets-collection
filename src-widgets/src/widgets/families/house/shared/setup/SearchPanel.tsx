/**
 * The finds of the Gerätesuche in „Haus einrichten“, in the place of the cards: those without a room first, then
 * room by room, each to be ticked, and taken over in one step.
 *
 * @module widgets/families/house/shared/setup/SearchPanel
 */
import ArrowBack from '@mui/icons-material/ArrowBack';
import { Box, Button, Checkbox, CircularProgress, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { KIND_LOOKS } from '../kindLooks';
import { isGarden, type DeviceFind, type FindGroup, type FindRow, type FindsView } from './deviceFinds';
import type { DeviceSearch } from './useDeviceSearch';

/** What is found, in words: „24 Geräte, davon 2 ohne Raum“. */
function foundText({ roomless, groups }: FindsView): string {
    const rows = [...roomless, ...groups.flatMap(group => group.rows)];
    const homeless = roomless.filter(({ taken }) => !taken).length;
    const taken = rows.filter(row => row.taken).length;
    return [
        countedText('house_setup_found', rows.length, hostLanguage()),
        ...(homeless ? [translate('house_setup_found_roomless', String(homeless))] : []),
        ...(taken ? [translate('house_setup_found_taken', String(taken))] : []),
    ].join(', ');
}

/** A bordered group of finds. */
const Group = ({ name, children }: { readonly name: string; readonly children: ReactNode }): ReactElement => (
    <Box
        role="group"
        aria-label={name}
        sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, p: 0.5 }}
    >
        {children}
    </Box>
);

/** What the user still has to see to once a find is taken over; `undefined` where there is nothing. */
function openAt(find: DeviceFind): string | undefined {
    if (!isGarden(find)) {
        return find.mapping || find.kind === 'temperature' ? undefined : 'house_setup_unassigned';
    }
    const { parts } = find;
    if (parts.kind === 'mower' && parts.state && !parts.state.mapping) {
        return 'house_setup_unassigned';
    }
    return parts.kind === 'bed' && parts.start && !parts.start.ends ? 'house_setup_search_unsafe' : undefined;
}

/** What a find is: its symbol, its name and the adapter it comes from. */
function FindText({ row: { find, taken } }: { readonly row: FindRow }): ReactElement {
    const { Icon, label } = KIND_LOOKS[find.kind];
    const [adapter] = find.oid.split('.', 1);
    const open = taken ? undefined : openAt(find);
    return (
        <>
            <Icon
                titleAccess={translate(label)}
                sx={{ fontSize: 20, color: 'text.secondary', flexShrink: 0 }}
            />
            <Box
                title={find.oid}
                sx={{ flex: 1, minWidth: 0 }}
            >
                <Typography
                    variant="body2"
                    noWrap
                >
                    {taken ? taken.name : find.name}
                </Typography>
                {(taken || open) && (
                    <Typography
                        component="div"
                        variant="caption"
                        color={open ? 'warning' : 'textSecondary'}
                        noWrap
                    >
                        {translate(open ?? 'house_setup_taken')}
                    </Typography>
                )}
            </Box>
            <Typography
                variant="caption"
                color="textSecondary"
                noWrap
                sx={{ flexShrink: 0, maxWidth: 96 }}
            >
                {adapter}
            </Typography>
        </>
    );
}

/** The finds of a room. */
function RoomFinds({ group: { room, rows }, tick }: Pick<DeviceSearch, 'tick'> & { group: FindGroup }): ReactElement {
    const free = rows.filter(({ taken }) => !taken);
    const ticked = rows.filter(row => row.taken || row.ticked).length;
    return (
        <Group name={room.name}>
            <Box
                component="label"
                sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1, borderRadius: 1 }}
            >
                <Checkbox
                    size="small"
                    checked={ticked === rows.length}
                    indeterminate={ticked > 0 && ticked < rows.length}
                    disabled={free.length === 0}
                    onChange={() =>
                        tick(
                            free.map(({ find }) => find),
                            ticked < rows.length,
                        )
                    }
                    slotProps={{ input: { 'aria-label': translate('house_setup_search_room', room.name) } }}
                />
                <Typography
                    variant="body2"
                    noWrap
                    sx={{ flex: 1, fontWeight: 600 }}
                >
                    {room.name}
                </Typography>
                <Typography
                    variant="caption"
                    color="textSecondary"
                >
                    {translate('house_setup_search_of', String(ticked), String(rows.length))}
                </Typography>
            </Box>
            {rows.map(row => (
                <Box
                    key={row.find.oid}
                    component="label"
                    data-house-find={row.find.oid}
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        pl: 2.5,
                        pr: 1,
                        borderRadius: 1,
                        '&:hover': { bgcolor: 'action.hover' },
                    }}
                >
                    <Checkbox
                        size="small"
                        checked={row.taken !== undefined || row.ticked}
                        disabled={row.taken !== undefined}
                        onChange={(_event, on) => tick([row.find], on)}
                    />
                    <FindText row={row} />
                </Box>
            ))}
        </Group>
    );
}

/** The finds that have no room. */
function RoomlessFinds({ view, house }: Pick<DeviceSearch, 'house'> & { readonly view: FindsView }): ReactElement {
    const { roomless, rooms, chosenRooms } = view;
    return (
        <Group name={translate('house_setup_no_room')}>
            <Box sx={{ px: 1, pt: 0.5 }}>
                <Typography
                    variant="body2"
                    sx={{ fontWeight: 600 }}
                >
                    {translate('house_setup_no_room')}
                </Typography>
                <InfoBox
                    text={translate(rooms.length ? 'house_setup_search_roomless' : 'house_setup_search_no_target')}
                />
            </Box>
            {roomless.map(row => (
                <Box
                    key={row.find.oid}
                    data-house-find={row.find.oid}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, minHeight: 44 }}
                >
                    <FindText row={row} />
                    {!row.taken && rooms.length > 0 && (
                        <TextField
                            select
                            size="small"
                            value={chosenRooms[row.find.oid] ?? ''}
                            onChange={event => house(row.find, event.target.value)}
                            slotProps={{
                                select: {
                                    displayEmpty: true,
                                    SelectDisplayProps: {
                                        'aria-label': translate('house_setup_search_room_for', row.find.name),
                                    },
                                },
                            }}
                            sx={{ width: 160, flexShrink: 0 }}
                        >
                            <MenuItem value="">{translate('house_setup_search_choose_room')}</MenuItem>
                            {rooms.map(room => (
                                <MenuItem
                                    key={room.id}
                                    value={room.id}
                                >
                                    {room.name}
                                </MenuItem>
                            ))}
                        </TextField>
                    )}
                </Box>
            ))}
        </Group>
    );
}

/** Props of {@link SearchPanel}. */
export interface SearchPanelProps {
    readonly search: DeviceSearch;
    /** Takes over what is ticked. */
    readonly onTake: () => void;
    /** Goes back to the rooms; what is ticked is dropped. */
    readonly onBack: () => void;
}

/**
 * The finds.
 *
 * @param props - Component props, see {@link SearchPanelProps}.
 * @param props.search - The search.
 * @param props.onTake - Takes over what is ticked.
 * @param props.onBack - Goes back to the rooms.
 * @returns The panel; it fills its container.
 */
export default function SearchPanel({ search, onTake, onBack }: SearchPanelProps): ReactElement {
    const { progress, view } = search;
    const housed = view?.groups.flatMap(({ rows }) => rows).filter(({ taken }) => !taken) ?? [];
    const all = housed.every(({ ticked }) => ticked);
    const isEmpty = view && view.roomless.length === 0 && view.groups.length === 0;
    const says = {
        searching: translate('house_setup_searching'),
        failed: translate('house_setup_search_failed_short'),
        done: view ? foundText(view) : '',
    };

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, pl: 1, pr: 2, pt: 1.5, pb: 1, flexShrink: 0 }}>
                <IconButton
                    autoFocus
                    onClick={onBack}
                    aria-label={translate('house_setup_search_back')}
                    title={translate('house_setup_search_back')}
                >
                    <ArrowBack fontSize="small" />
                </IconButton>
                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="body2"
                        sx={{ fontWeight: 600 }}
                    >
                        {translate('house_setup_found_title')}
                    </Typography>
                    <Typography
                        component="div"
                        role="status"
                        variant="caption"
                        color="textSecondary"
                    >
                        {progress && says[progress]}
                    </Typography>
                </Box>
            </Box>
            <Box
                data-house-finds=""
                sx={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: { md: 'auto' },
                    px: 2,
                    pt: 0.5,
                    pb: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                    '& > *': { flexShrink: 0 },
                }}
            >
                {progress === 'searching' && (
                    <CircularProgress
                        size={24}
                        aria-hidden
                        sx={{ alignSelf: 'center', my: 3 }}
                    />
                )}
                {progress === 'failed' && (
                    <>
                        <InfoBox
                            tone="warning"
                            text={translate('house_setup_search_failed')}
                        />
                        <Button
                            variant="outlined"
                            onClick={search.start}
                            sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
                        >
                            {translate('house_setup_search_again')}
                        </Button>
                    </>
                )}
                {isEmpty && (
                    <InfoBox
                        tone="warning"
                        text={translate(
                            view.hasRooms ? 'house_setup_search_nothing' : 'house_setup_search_without_rooms',
                        )}
                    />
                )}
                {view && view.roomless.length > 0 && (
                    <RoomlessFinds
                        view={view}
                        house={search.house}
                    />
                )}
                {view?.groups.map(group => (
                    <RoomFinds
                        key={group.room.id}
                        group={group}
                        tick={search.tick}
                    />
                ))}
                {view && <InfoBox text={translate('house_setup_search_missing')} />}
            </Box>
            {view && !isEmpty && (
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 1,
                        px: 2,
                        py: 1.25,
                        borderTop: 1,
                        borderColor: 'divider',
                        flexShrink: 0,
                    }}
                >
                    <Button
                        disabled={housed.length === 0}
                        onClick={() =>
                            search.tick(
                                housed.map(({ find }) => find),
                                !all,
                            )
                        }
                        sx={{ textTransform: 'none' }}
                    >
                        {translate(all && housed.length > 0 ? 'house_setup_search_none' : 'house_setup_search_all')}
                    </Button>
                    <Button
                        variant="contained"
                        disabled={view.chosen === 0}
                        onClick={onTake}
                        sx={{ textTransform: 'none' }}
                    >
                        {countedText('house_setup_take', view.chosen, hostLanguage())}
                    </Button>
                </Box>
            )}
        </>
    );
}
