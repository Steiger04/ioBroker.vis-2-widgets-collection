/**
 * The preview of „Haus einrichten“: a house widget on the working copy, with what the devices really report.
 *
 * @module widgets/families/house/shared/setup/HousePreview
 * @remarks
 * The content of the widget in its frame, under the theme of the collection as on the canvas, and with the house
 * of the working copy around it ({@link HouseOfList}). Nothing in it reaches a device: the context it runs in has a
 * connection that only reads ({@link readingOnly}), and no value is set; {@link HouseOfList} offers nothing to operate.
 * A tap on a room belongs to the window instead.
 */
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useMemo, useState, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import CollectionProvider from '@/core/widget/CollectionProvider';
import { WIDGET_FRAME_KEYS } from '@/core/theme/widgetFrame';
import { translate } from '@/core/util/translate';
import type { AllCollectionContextProps } from '@/types';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import type { Vacancy } from '../HouseOperation';
import { HouseOfList } from '../House';
import type { StoredDeviceList } from '../houseWatch';
import { monitoredText } from './deviceKinds';
import { HOUSE_PREVIEWS } from './housePreviews';

/** What a widget in the preview may ask ioBroker for. */
const READING = [
    'getState',
    'subscribeState',
    'unsubscribeState',
    'getObject',
    'subscribeObject',
    'unsubscribeObject',
    'getHistory',
    'registerConnectionHandler',
    'unregisterConnectionHandler',
    'getSystemConfig',
] as const satisfies readonly (keyof Connection)[];

/**
 * A connection that only reads: every way to write is closed, whatever a widget does with it.
 *
 * @param connection - The host's connection.
 * @returns The connection.
 */
function readingOnly(connection: Connection): Connection {
    const reading = Object.fromEntries(
        READING.map(name => [name, (connection[name] as (...args: unknown[]) => unknown).bind(connection)]),
    );
    const refuse = (): Promise<never> => Promise.reject(new Error('The preview does not write'));
    return { ...reading, setState: refuse, setObject: refuse } as unknown as Connection;
}

const nothing = (): void => undefined;

/** Props of {@link HousePreview}. */
export interface HousePreviewProps {
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** The working copy as a widget would read it. */
    readonly house: Extract<StoredDeviceList, { kind: 'list' }>;
    /** The id of the room a widget of one room shows; where the list does not have it, its first one. */
    readonly room?: string;
    /** Takes the id of the room the user taps. */
    readonly onRoom?: (room: string) => void;
    /** What stands at the free places of the picture, while a room is given one. */
    readonly vacancy?: Vacancy;
    /** What is to know of the preview just now; by default that it shows real values and switches nothing. */
    readonly note?: string;
}

/**
 * The preview with its switcher.
 *
 * @param props - Component props, see {@link HousePreviewProps}.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.house - The working copy.
 * @param props.room - The room a widget of one room shows.
 * @param props.onRoom - Takes the room the user taps.
 * @param props.vacancy - What stands at the free places.
 * @param props.note - What is to know of it just now.
 * @returns The preview.
 */
export default function HousePreview({
    connection,
    theme,
    house,
    room,
    onRoom,
    vacancy,
    note,
}: HousePreviewProps): ReactElement {
    const [shown, setShown] = useState(HOUSE_PREVIEWS[0].id);
    const { Content, size, showsOpenRoom } = HOUSE_PREVIEWS.find(({ id }) => id === shown) ?? HOUSE_PREVIEWS[0];
    const isPlacing = vacancy !== undefined;
    const [wasPlacing, setWasPlacing] = useState(isPlacing);
    if (wasPlacing !== isPlacing) {
        setWasPlacing(isPlacing);
        // The free places are in the picture of the house alone; the widget of one room shows the very room that was
        // opened, so it stays.
        if (isPlacing && !showsOpenRoom) {
            setShown(HOUSE_PREVIEWS[0].id);
        }
    }
    const reading = useMemo(() => readingOnly(connection), [connection]);
    const { rooms } = house.list;
    const raum = (rooms.find(({ id }) => id === room) ?? rooms[0])?.id;
    const context = useMemo(
        () =>
            ({
                id: 'house-setup-preview',
                refService: { current: null },
                style: {},
                widget: { data: { raum }, style: {} },
                setValue: nothing,
                setState: nothing,
                values: {},
                isSignalVisible: () => false,
                getPropertyValue: nothing,
                mode: theme.palette.mode,
                socket: reading,
                lang: hostLanguage(),
                theme,
            }) as unknown as AllCollectionContextProps,
        [raum, reading, theme],
    );

    return (
        <Box
            data-house-preview=""
            sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, flex: 1, minHeight: 0 }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={shown}
                    onChange={(_event, id: string | null) => id !== null && setShown(id)}
                    aria-label={translate('house_setup_preview')}
                >
                    {HOUSE_PREVIEWS.map(({ id, label }) => (
                        <ToggleButton
                            key={id}
                            value={id}
                            sx={{ textTransform: 'none', px: 1.5, py: 0.5 }}
                        >
                            {translate(label)}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <Typography
                    variant="caption"
                    color="textSecondary"
                    noWrap
                    data-house-monitored=""
                    title={monitoredText(house.list)}
                >
                    {monitoredText(house.list)}
                </Typography>
            </Box>
            <Box
                sx={{
                    flex: 1,
                    minHeight: 320,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                {house.list.devices.length === 0 ? (
                    <Typography
                        variant="body2"
                        color="textSecondary"
                        sx={{ textAlign: 'center' }}
                    >
                        {translate('house_setup_preview_empty')}
                    </Typography>
                ) : (
                    <HouseOfList
                        connection={reading}
                        list={house}
                        onRoom={onRoom}
                        vacancy={vacancy}
                    >
                        <Box sx={{ ...size, maxWidth: '100%', maxHeight: '100%' }}>
                            <CollectionProvider
                                context={context}
                                frameKeys={WIDGET_FRAME_KEYS}
                            >
                                <CollectionBase
                                    data={{}}
                                    cornerIcon={false}
                                >
                                    <Content />
                                </CollectionBase>
                            </CollectionProvider>
                        </Box>
                    </HouseOfList>
                )}
            </Box>
            <Typography
                variant="caption"
                color="textSecondary"
            >
                {note ?? translate('house_setup_preview_note')}
            </Typography>
        </Box>
    );
}
