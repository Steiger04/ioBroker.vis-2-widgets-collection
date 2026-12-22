/**
 * The steps of setting the house up: what each one makes of the device list (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/houseDraft
 * @remarks
 * The window works on a copy of the list and stores it as a whole. A room ioBroker has is offered, but enters the
 * list only with what the user gives it: a device, a name. It keeps the id it has in ioBroker, so a room that is
 * removed and comes back is the same one for the widget of a room. Nothing here reaches ioBroker's rooms. Pure.
 */
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import { recogniseCommand, recogniseMapping, recogniseWeather, type DeviceMapping } from '../deviceRecognition';
import {
    BUILDINGS,
    DEVICE_LIST_VERSION,
    SNOW_HOURS,
    STANDARD_EMERGENCY_NUMBER,
    type DeviceKind,
    type DeviceList,
    type DeviceListReading,
    type HouseDevice,
    type HouseKind,
    type HouseRoom,
    type HouseWeather,
    type ListedDevice,
    type LockCommand,
    type LockDevice,
} from '../deviceList';
import { GARDEN_KINDS, TOO_LONG_MINUTES, WATERING_MINUTES } from '../gardenDevices';

/** The house nobody has set up yet. */
export const EMPTY_HOUSE: DeviceList = {
    version: DEVICE_LIST_VERSION,
    building: BUILDINGS[0],
    emergencyNumber: STANDARD_EMERGENCY_NUMBER,
    unlockAllowed: false,
    rooms: [],
    devices: [],
    weather: { snowHours: SNOW_HOURS.standard },
};

/**
 * A house with nothing but some devices, as the widgets read one: what they make of these alone.
 *
 * @param devices - The devices.
 * @returns The house.
 */
export const houseOfDevices = (devices: readonly ListedDevice[]): Extract<DeviceListReading, { kind: 'list' }> => ({
    kind: 'list',
    list: { ...EMPTY_HOUSE, devices },
    newer: false,
    dropped: 0,
});

/** The Gerätearten of the house in the order they are named; those the search knows. */
export const HOUSE_KINDS: readonly HouseKind[] = ['light', 'window', 'smoke', 'lock', 'temperature'];

/** All Gerätearten in the order they are named. */
export const DEVICE_KINDS: readonly DeviceKind[] = [...HOUSE_KINDS, ...GARDEN_KINDS];

/** A room of ioBroker. */
export interface OfferedRoom {
    /** The id of its enum. */
    readonly id: string;
    readonly name: string;
}

/** A room as the window lists it. */
export interface RoomEntry {
    /** The room; `undefined` for the devices whose room the list does not have. */
    readonly room: HouseRoom | undefined;
    readonly devices: readonly ListedDevice[];
    /** Whether the list has the room; one of ioBroker's that it has not is only offered. */
    readonly listed: boolean;
}

/**
 * The rooms the window lists.
 *
 * @param list - The device list.
 * @param offered - The rooms of ioBroker.
 * @returns The rooms of the list, then the others of ioBroker, then the devices without a room, if there are any.
 */
export function roomEntriesOf(list: DeviceList, offered: readonly OfferedRoom[]): readonly RoomEntry[] {
    const ids = new Set(list.rooms.map(({ id }) => id));
    const taken = new Set(list.rooms.flatMap(({ id, source }) => [id, source]));
    const homeless = list.devices.filter(({ room }) => !ids.has(room));
    return [
        ...list.rooms.map(room => ({
            room,
            devices: list.devices.filter(device => device.room === room.id),
            listed: true,
        })),
        ...offered
            .filter(({ id }) => !taken.has(id))
            .map(({ id, name }) => ({ room: { id, name, source: id, places: {} }, devices: [], listed: false })),
        ...(homeless.length ? [{ room: undefined, devices: homeless, listed: false }] : []),
    ];
}

/**
 * The list with a room as it is given: changed where the list has it, else added.
 *
 * @param list - The device list.
 * @param room - The room.
 * @returns The new list.
 */
export const withRoom = (list: DeviceList, room: HouseRoom): DeviceList => ({
    ...list,
    rooms: list.rooms.some(({ id }) => id === room.id)
        ? list.rooms.map(one => (one.id === room.id ? room : one))
        : [...list.rooms, room],
});

/**
 * The list without a room and its devices.
 *
 * @param list - The device list.
 * @param id - The id of the room.
 * @returns The new list.
 */
export const withoutRoom = (list: DeviceList, id: string): DeviceList => ({
    ...list,
    rooms: list.rooms.filter(room => room.id !== id),
    devices: list.devices.filter(device => device.room !== id),
});

/** The list with the room, as the list has it or else as it is given. */
const housing = (list: DeviceList, room: HouseRoom): DeviceList =>
    list.rooms.some(({ id }) => id === room.id) ? list : withRoom(list, room);

/**
 * The list with one room changed, as the list has it or else as it is given.
 *
 * @param list - The device list.
 * @param room - The room, the list's or one of ioBroker's.
 * @param change - Makes the new room of the current one.
 * @returns The new list.
 */
export function withRoomChanged(
    list: DeviceList,
    room: HouseRoom,
    change: (current: HouseRoom) => HouseRoom,
): DeviceList {
    const housed = housing(list, room);
    return { ...housed, rooms: housed.rooms.map(one => (one.id === room.id ? change(one) : one)) };
}

/** A name no device of the list has: numbered where it is taken. */
function freeName(list: DeviceList, name: string): string {
    const taken = new Set(list.devices.map(device => device.name));
    let free = name;
    for (let n = 2; taken.has(free); n++) {
        free = `${name} ${n}`;
    }
    return free;
}

/**
 * The list with a new device.
 *
 * @param list - The device list.
 * @param room - Its room, the list's or one of ioBroker's.
 * @param device - The device; its name is numbered where the house has it already.
 * @returns The new list.
 */
export const withNewDevice = (list: DeviceList, room: HouseRoom, device: ListedDevice): DeviceList => ({
    ...housing(list, room),
    devices: [...list.devices, { ...device, room: room.id, name: freeName(list, device.name) }],
});

/** A device without a data point. */
function newDevice(kind: DeviceKind, base: { id: string; room: string; name: string }): ListedDevice {
    switch (kind) {
        case 'bed':
            return { ...base, kind, minutes: WATERING_MINUTES.standard, tooLongAfter: TOO_LONG_MINUTES.standard };
        case 'mower':
        case 'barrel':
            return { ...base, kind };
        default:
            return { ...base, kind, oid: '' };
    }
}

/**
 * The list with a new device, still without a data point.
 *
 * @param list - The device list.
 * @param room - Its room, the list's or one of ioBroker's.
 * @param kind - Its Geräteart.
 * @param given - What it is given.
 * @param given.id - Its id.
 * @param given.name - Its name, numbered where the house has it already.
 * @returns The new list.
 */
export const withDevice = (
    list: DeviceList,
    room: HouseRoom,
    kind: DeviceKind,
    { id, name }: { readonly id: string; readonly name: string },
): DeviceList => withNewDevice(list, room, newDevice(kind, { id, room: room.id, name }));

/**
 * The list with one device changed.
 *
 * @param list - The device list.
 * @param id - The id of the device.
 * @param change - Makes the new device of the current one.
 * @returns The new list.
 */
export const withDeviceChanged = (
    list: DeviceList,
    id: string,
    change: (device: ListedDevice) => ListedDevice,
): DeviceList => ({ ...list, devices: list.devices.map(device => (device.id === id ? change(device) : device)) });

/**
 * The list with a device moved to a room, the list's or one of ioBroker's.
 *
 * @param list - The device list.
 * @param id - The id of the device.
 * @param room - The room.
 * @returns The new list.
 */
export const withDeviceIn = (list: DeviceList, id: string, room: HouseRoom): DeviceList =>
    withDeviceChanged(housing(list, room), id, device => ({ ...device, room: room.id }));

/**
 * The list without a device.
 *
 * @param list - The device list.
 * @param id - The id of the device.
 * @returns The new list.
 */
export const withoutDevice = (list: DeviceList, id: string): DeviceList => ({
    ...list,
    devices: list.devices.filter(device => device.id !== id),
});

/** A device whose state comes from a Wertezuordnung. */
type MappedDevice = Exclude<HouseDevice, { kind: 'temperature' }>;

/** The device without its mapping, and without the word of the user who checked it. */
function unmapped(device: MappedDevice): HouseDevice {
    const { mapping: _mapping, checked: _checked, ...rest } = device as LockDevice;
    return rest;
}

/** A command point of a lock, not checked at the door. */
const commandAt = (oid: string, mapping: LockCommand['mapping']): LockCommand => ({
    oid,
    ...(mapping && !isEmptyMapping(mapping) ? { mapping } : {}),
});

/**
 * The device with another mapping; an empty one counts as none. What the user checked at the door was the one before.
 *
 * @param device - The device.
 * @param mapping - The mapping.
 * @returns The device.
 */
export const withMapping = (device: HouseDevice, mapping: DeviceMapping | undefined): HouseDevice =>
    device.kind === 'temperature'
        ? device
        : ({ ...unmapped(device), ...(mapping && !isEmptyMapping(mapping) ? { mapping } : {}) } as HouseDevice);

/**
 * A device bound to a data point: its Wertezuordnung is the one the data point prefills, or none — never the one
 * of the data point before, which may say the opposite.
 * What the user checked at the door was that one, too, with the commands of a lock.
 *
 * @param device - The device.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The device.
 */
export function boundTo(device: HouseDevice, oid: string, common: ioBroker.StateCommon | undefined): HouseDevice {
    if (device.kind === 'temperature') {
        return { ...device, oid };
    }
    // Recognised for the kind of this very device.
    const bound = withMapping({ ...device, oid }, recogniseMapping(device.kind, common));
    return bound.kind === 'lock' && bound.command
        ? { ...bound, command: commandAt(bound.command.oid, bound.command.mapping) }
        : bound;
}

/**
 * A lock that takes its commands at a data point of its own, with the Wertezuordnung that one prefills or none.
 *
 * @param lock - The lock.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The lock.
 */
export const toldAt = (lock: LockDevice, oid: string, common: ioBroker.StateCommon | undefined): LockDevice => ({
    ...lock,
    command: commandAt(oid, recogniseCommand(common)),
});

/**
 * A lock with another Wertezuordnung of its commands. What the user checked at the door was the one before.
 *
 * @param lock - The lock; it has a command point.
 * @param mapping - The mapping.
 * @returns The lock.
 */
export const withCommandMapping = (lock: LockDevice, mapping: LockCommand['mapping']): LockDevice =>
    lock.command ? { ...lock, command: commandAt(lock.command.oid, mapping) } : lock;

/**
 * The list with the Winterpause turned on or off.
 *
 * @param list - The device list.
 * @param rests - Whether the water is turned off.
 * @returns The new list.
 */
export function withWinterBreak(list: DeviceList, rests: boolean): DeviceList {
    const { winterBreak: _before, ...rest } = list;
    return rests ? { ...rest, winterBreak: true } : rest;
}

/**
 * The list with the gerechnete Bilder on or off; only that they are off is stored.
 *
 * @param list - The device list.
 * @param isOn - Whether they are on.
 * @returns The new list.
 */
export function withRenderedPictures(list: DeviceList, isOn: boolean): DeviceList {
    const { renderedPictures: _before, ...rest } = list;
    return isOn ? rest : { ...rest, renderedPictures: false };
}

/**
 * The list with its weather changed.
 *
 * @param list - The device list.
 * @param change - Makes the new weather of the current one.
 * @returns The new list.
 */
export const withWeather = (list: DeviceList, change: (weather: HouseWeather) => HouseWeather): DeviceList => ({
    ...list,
    weather: change(list.weather),
});

/**
 * The weather taken from a data point, with the Wertezuordnung it prefills or none, as for a device ({@link boundTo}).
 *
 * @param weather - The weather.
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The new weather.
 */
export function withWeatherFrom(
    weather: HouseWeather,
    oid: string,
    common: ioBroker.StateCommon | undefined,
): HouseWeather {
    const mapping = recogniseWeather(common);
    return { ...weather, condition: { oid, ...(mapping ? { mapping } : {}) } };
}

/**
 * An id for something new in the list. It is never used again, not even after the thing is removed: a widget may
 * still name it.
 *
 * @returns The id.
 */
export const newId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
