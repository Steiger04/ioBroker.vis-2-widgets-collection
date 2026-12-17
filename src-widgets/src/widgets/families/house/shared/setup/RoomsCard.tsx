/**
 * The card „Räume und Geräte“ of „Haus einrichten“: the rooms of the house and of ioBroker, and the devices of the
 * one that is open.
 *
 * @module widgets/families/house/shared/setup/RoomsCard
 */
import Add from '@mui/icons-material/Add';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import ExpandMore from '@mui/icons-material/ExpandMore';
import Search from '@mui/icons-material/Search';
import { Box, Button, ButtonBase, Collapse, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useEffect, useId, useRef, type ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import SectionCard from '@/core/ui/SectionCard';
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import type { DeviceKind, DeviceList, HouseRoom } from '../deviceList';
import { KIND_LOOKS } from '../kindLooks';
import { devicesText, isBound } from './deviceKinds';
import DeviceRow from './DeviceRow';
import {
    DEVICE_KINDS,
    newId,
    roomEntriesOf,
    withDevice,
    withoutRoom,
    withRoom,
    withRoomChanged,
    type RoomEntry,
} from './houseDraft';
import PlaceField from './PlaceField';
import { placeOf } from './placement';
import SetupField from './SetupField';
import type { EditHouse } from './useHouseSetup';
import type { OfferedRooms } from './useOfferedRooms';

/** What of the rooms is open. */
export interface RoomsPlace {
    /** The id of the open room; {@link NO_ROOM} for the devices without one. */
    readonly room?: string;
    /** The id of the open device. */
    readonly device?: string;
    /** Takes the focus to the open device. */
    readonly focus?: true;
    /** Brings the open room into view. */
    readonly show?: true;
    /** Takes the focus to the name of the open room, to be typed over. */
    readonly naming?: true;
}

/** Stands for the room of the devices without one. */
export const NO_ROOM = '';

/** What the rooms and their devices share. */
interface RoomsShared {
    /** The working copy as it is shown. */
    readonly list: DeviceList;
    readonly edit: EditHouse;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    readonly place: RoomsPlace;
    readonly onPlace: (place: RoomsPlace) => void;
}

/** One room. */
function RoomPanel({
    entry,
    rooms,
    list: shown,
    edit,
    connection,
    theme,
    place,
    onPlace,
}: RoomsShared & { readonly entry: RoomEntry; readonly rooms: readonly HouseRoom[] }): ReactElement {
    const { room, devices, listed } = entry;
    const key = room?.id ?? NO_ROOM;
    const open = place.room === key;
    const details = useId();
    const head = useRef<HTMLButtonElement>(null);
    const naming = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (!open || !place.show) {
            return undefined;
        }
        // The room has just opened, another one closed: its place is known with the next frame.
        const frame = requestAnimationFrame(() => head.current?.scrollIntoView({ block: 'start' }));
        return () => cancelAnimationFrame(frame);
    }, [open, place]);
    useEffect(() => {
        if (open && place.naming) {
            naming.current?.select();
            naming.current?.focus({ preventScroll: true });
        }
    }, [open, place]);
    const unplaced = listed && placeOf(shown, key) === undefined;
    const kinds = DEVICE_KINDS.filter(kind => devices.some(device => device.kind === kind));

    const add = (kind: DeviceKind): void => {
        if (room) {
            const id = newId();
            edit(list =>
                withDevice(list, room, kind, { id, name: `${translate(KIND_LOOKS[kind].label)} ${room.name}` }),
            );
            onPlace({ room: key, device: id, focus: true });
        }
    };

    return (
        <Box
            component="li"
            data-house-room={key}
            sx={{
                listStyle: 'none',
                border: 1,
                borderColor: open ? 'primary.main' : 'divider',
                borderRadius: 1.5,
                overflow: 'hidden',
            }}
        >
            <ButtonBase
                ref={head}
                onClick={() => onPlace(open ? {} : { room: key })}
                aria-expanded={open}
                aria-controls={details}
                sx={{
                    width: '100%',
                    display: 'flex',
                    gap: 1,
                    px: 1,
                    py: 0.75,
                    textAlign: 'left',
                    '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
                }}
            >
                <ExpandMore
                    fontSize="small"
                    sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : undefined }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                        variant="body2"
                        noWrap
                        sx={{ fontWeight: 500 }}
                    >
                        {room ? room.name : translate('house_setup_no_room')}
                    </Typography>
                    <Typography
                        component="div"
                        variant="caption"
                        color="textSecondary"
                        noWrap
                    >
                        {[
                            // First: of a long line the end is cut off, and the symbols name the devices too.
                            ...(unplaced ? [translate('house_setup_room_unplaced')] : []),
                            devicesText(devices) || translate('house_setup_room_empty'),
                        ].join(' · ')}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.75, color: 'text.secondary' }}>
                    {kinds.map(kind => {
                        const { Icon } = KIND_LOOKS[kind];
                        return (
                            <Icon
                                key={kind}
                                sx={{ fontSize: 16 }}
                            />
                        );
                    })}
                </Box>
            </ButtonBase>
            <Collapse
                in={open}
                timeout={0}
                unmountOnExit
                id={details}
            >
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, px: 1, pt: 0.5, pb: 1.5 }}>
                    {room && (
                        <>
                            <SetupField
                                label={translate('house_setup_room_name')}
                                value={room.name}
                                standard={translate('house_setup_new_room')}
                                inputRef={naming}
                                onChange={name =>
                                    edit(list => withRoomChanged(list, room, one => ({ ...one, name })), `room:${key}`)
                                }
                            />
                            <PlaceField
                                list={shown}
                                room={room}
                                edit={edit}
                            />
                        </>
                    )}
                    {devices.length > 0 && (
                        <Box
                            component="ul"
                            sx={{ m: 0, p: 0 }}
                        >
                            {devices.map(device => (
                                <DeviceRow
                                    key={device.id}
                                    device={device}
                                    devices={shown.devices}
                                    rooms={rooms}
                                    connection={connection}
                                    theme={theme}
                                    edit={edit}
                                    open={place.device === device.id}
                                    onToggle={() =>
                                        onPlace({
                                            room: key,
                                            ...(place.device === device.id ? {} : { device: device.id }),
                                        })
                                    }
                                    focus={place.focus && place.device === device.id ? place : undefined}
                                    onRemoved={() => head.current?.focus()}
                                />
                            ))}
                        </Box>
                    )}
                    {room && (
                        <Box
                            role="group"
                            aria-label={translate('house_setup_by_hand')}
                            sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}
                        >
                            <Typography
                                variant="caption"
                                color="textSecondary"
                            >
                                {translate('house_setup_by_hand')}
                            </Typography>
                            {DEVICE_KINDS.map(kind => (
                                <Button
                                    key={kind}
                                    size="small"
                                    variant="outlined"
                                    onClick={() => add(kind)}
                                    sx={{ textTransform: 'none' }}
                                >
                                    {translate(KIND_LOOKS[kind].label)}
                                </Button>
                            ))}
                        </Box>
                    )}
                    {listed && (
                        <Button
                            size="small"
                            color="inherit"
                            startIcon={<DeleteOutlined />}
                            onClick={() => {
                                edit(list => withoutRoom(list, key));
                                onPlace({});
                            }}
                            sx={{ alignSelf: 'flex-start', textTransform: 'none', color: 'text.secondary' }}
                        >
                            {translate('house_setup_remove_room')}
                        </Button>
                    )}
                </Box>
            </Collapse>
        </Box>
    );
}

/** Props of {@link RoomsCard}. */
export interface RoomsCardProps extends RoomsShared {
    /** The rooms of ioBroker. */
    readonly offered: OfferedRooms;
    readonly expanded: boolean;
    readonly onExpandedChange: (expanded: boolean) => void;
    /** Starts the search for devices. */
    readonly onSearch: () => void;
    /** Whether the card comes back from the search: its button has the focus then. */
    readonly searched: boolean;
}

/**
 * The card „Räume und Geräte“.
 *
 * @param props - Component props, see {@link RoomsCardProps}.
 * @param props.list - The working copy as it is shown.
 * @param props.offered - The rooms of ioBroker.
 * @param props.expanded - Whether the card is open.
 * @param props.onExpandedChange - Opens and closes it.
 * @param props.onSearch - Starts the search for devices.
 * @param props.searched - Whether the card comes back from the search.
 * @returns The card.
 */
export default function RoomsCard({
    list,
    offered,
    expanded,
    onExpandedChange,
    onSearch,
    searched,
    ...shared
}: RoomsCardProps): ReactElement {
    const entries = roomEntriesOf(list, Array.isArray(offered) ? offered : []);
    const rooms = entries.flatMap(({ room }) => room ?? []);
    const { edit, onPlace } = shared;
    const unplaced = list.rooms.filter(({ id }) => placeOf(list, id) === undefined);

    const addRoom = (): void => {
        const id = newId();
        edit(house => withRoom(house, { id, name: translate('house_setup_new_room'), places: {} }));
        // It stands at the top of the rooms, the button below them.
        onPlace({ room: id, show: true, naming: true });
    };

    return (
        <SectionCard
            title={translate('house_setup_rooms')}
            // One number: all kinds by name do not fit beside the title; the preview names them.
            summary={
                list.devices.length > 0
                    ? countedText('house_setup_found', list.devices.length, hostLanguage())
                    : translate('house_setup_room_empty')
            }
            issueCount={list.devices.filter(device => !isBound(device)).length}
            expanded={expanded}
            onExpandedChange={onExpandedChange}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                    variant="contained"
                    fullWidth
                    autoFocus={searched}
                    startIcon={<Search />}
                    onClick={onSearch}
                    sx={{ textTransform: 'none' }}
                >
                    {translate('house_setup_search')}
                </Button>
                {list.devices.length === 0 && (
                    <Typography
                        variant="body2"
                        color="textSecondary"
                        sx={{ py: 1, textAlign: 'center' }}
                    >
                        {translate('house_setup_empty')}
                    </Typography>
                )}
                {offered === 'failed' ? (
                    <InfoBox
                        tone="warning"
                        text={translate('house_setup_rooms_unread')}
                    />
                ) : (
                    offered && rooms.length === 0 && <InfoBox text={translate('house_setup_no_rooms')} />
                )}
                <Box
                    component="ul"
                    sx={{ display: 'flex', flexDirection: 'column', gap: 1, m: 0, p: 0 }}
                >
                    {entries.map(entry => (
                        <RoomPanel
                            key={entry.room?.id ?? NO_ROOM}
                            entry={entry}
                            rooms={rooms}
                            list={list}
                            {...shared}
                        />
                    ))}
                </Box>
                {unplaced.length > 0 && (
                    <InfoBox text={translate('house_setup_unplaced', unplaced.map(({ name }) => name).join(', '))} />
                )}
                <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={addRoom}
                    sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
                >
                    {translate('house_setup_add_room')}
                </Button>
            </Box>
        </SectionCard>
    );
}
