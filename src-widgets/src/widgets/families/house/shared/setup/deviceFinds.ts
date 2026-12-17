/**
 * What the Gerätesuche found, and the step that takes it over into the device list.
 *
 * @module widgets/families/house/shared/setup/deviceFinds
 * @remarks
 * A find is a suggestion. What the list has already is recognised by its data point and stays as the user left it,
 * name, room, Wertezuordnung and „Bleibt an“ included. Pure, and without the Type-Detector, which only
 * `deviceSearch` carries.
 */
import {
    isGardenDevice,
    pointsOf,
    type DeviceList,
    type HouseDevice,
    type HouseKind,
    type HouseRoom,
    type ListedDevice,
    type LockCommand,
} from '../deviceList';
import type { GardenDevice, GardenKind } from '../gardenDevices';
import type { DeviceMapping } from '../deviceRecognition';
import { DEVICE_KINDS, roomEntriesOf, withNewDevice, type OfferedRoom } from './houseDraft';

/** What the search knows of every device it found. */
interface FindBase {
    /** The data point it was recognised by: the one that reports it, and no other find has it. */
    readonly oid: string;
    /** Every data point that stands for it, so it is recognised when the user has chosen another one. */
    readonly states: readonly string[];
    /** Its name; empty where ioBroker knows none but a technical one. */
    readonly name: string;
    /** The id of its room in ioBroker. */
    readonly room?: string;
}

/** A device of the house the search found. */
export interface HouseFind extends FindBase {
    readonly kind: HouseKind;
    readonly mapping?: DeviceMapping;
    /** Where a lock takes its commands, when that is another data point. */
    readonly command?: LockCommand;
}

/** A garden device without what its find and the list say of it. */
type PartsOf<Device> = Device extends GardenDevice ? Omit<Device, 'id' | 'room' | 'name'> : never;

/** The data points of a garden device with all that is known of them. */
export type GardenParts = PartsOf<GardenDevice>;

/** A device of the garden the search found. */
export interface GardenFind extends FindBase {
    readonly kind: GardenKind;
    readonly parts: GardenParts;
    /** The data point that holds its name, where the adapter keeps it in a value. */
    readonly nameAt?: string;
}

/** A device the search found. */
export type DeviceFind = HouseFind | GardenFind;

/** Whether a find is a device of the garden. */
export const isGarden = (find: DeviceFind): find is GardenFind => 'parts' in find;

/**
 * The order finds are listed in: by Geräteart, then by name, then by data point.
 *
 * @param a - A find.
 * @param b - Another one.
 * @returns Below 0 where the first one comes first.
 */
export const inListOrder = (a: DeviceFind, b: DeviceFind): number =>
    DEVICE_KINDS.indexOf(a.kind) - DEVICE_KINDS.indexOf(b.kind) ||
    a.name.localeCompare(b.name) ||
    (a.oid < b.oid ? -1 : 1);

/** The result of a search. */
export interface SearchResult {
    readonly finds: readonly DeviceFind[];
    /** The rooms of ioBroker, whether something was found in them or not. */
    readonly rooms: readonly OfferedRoom[];
}

/** What the user chose of the finds, by data point. */
export interface FindsChoice {
    readonly ticked: ReadonlySet<string>;
    /** The rooms given to finds that have none. */
    readonly rooms: Readonly<Record<string, string>>;
}

/** A find as the window lists it. */
export interface FindRow {
    readonly find: DeviceFind;
    /** The device of the list it is already. */
    readonly taken: ListedDevice | undefined;
    /** Whether it is to be taken over. */
    readonly ticked: boolean;
}

/** The finds of a room. */
export interface FindGroup {
    readonly room: HouseRoom;
    readonly rows: readonly FindRow[];
}

/** The finds as the window lists them. */
export interface FindsView {
    /** Those that have no room: the user gives them one. */
    readonly roomless: readonly FindRow[];
    readonly groups: readonly FindGroup[];
    /** The rooms a device can be given, the list's and those of ioBroker. */
    readonly rooms: readonly HouseRoom[];
    /** The rooms that finds without one were given, by data point. */
    readonly chosenRooms: FindsChoice['rooms'];
    /** Whether ioBroker has rooms at all. */
    readonly hasRooms: boolean;
    /** How many are to be taken over. */
    readonly chosen: number;
    /** The list with them. */
    readonly list: DeviceList;
}

/**
 * The device of the list that a find is: a device of the house by what reports it, one of the garden by any data point
 * that is the find's own.
 */
const takenAs = (find: DeviceFind, list: DeviceList): ListedDevice | undefined => {
    const isOwn = (oid: string): boolean => oid !== '' && find.states.includes(oid);
    return list.devices.find(device =>
        isGardenDevice(device) ? isGarden(find) && pointsOf(device).some(isOwn) : !isGarden(find) && isOwn(device.oid),
    );
};

/**
 * A find as a device of the list.
 *
 * @param find - The find.
 * @param id - Its id there; empty as long as it is none yet.
 * @returns The device; its room comes with {@link withNewDevice}.
 */
export function deviceOf(find: DeviceFind, id: string = ''): ListedDevice {
    const base = { id, room: '', name: find.name };
    if (isGarden(find)) {
        return { ...base, ...find.parts };
    }
    const { kind, oid, mapping, command } = find;
    // Recognised for this very kind, see `deviceSearch`.
    return {
        ...base,
        kind,
        oid,
        ...(mapping ? { mapping } : {}),
        ...(command ? { command } : {}),
    } as HouseDevice;
}

/**
 * What is ticked once the search is done: everything that has a room. Where the list has some of the finds already,
 * nothing is: the user may have left out the others on purpose.
 *
 * @param result - The result.
 * @param list - The device list.
 * @returns The choice.
 */
export function firstChoice(result: SearchResult, list: DeviceList): FindsChoice {
    const { finds } = result;
    const again = finds.some(find => takenAs(find, list));
    return { ticked: new Set(again ? [] : finds.filter(({ room }) => room).map(({ oid }) => oid)), rooms: {} };
}

/**
 * The finds by room, with what was chosen of them.
 *
 * @param result - The result.
 * @param choice - The choice.
 * @param list - The device list.
 * @param idOf - The id a find has as a device of the list: the same one every time.
 * @returns The finds.
 */
export function findsView(
    result: SearchResult,
    choice: FindsChoice,
    list: DeviceList,
    idOf: (find: DeviceFind) => string,
): FindsView {
    const { finds, rooms: offered } = result;
    const rooms = roomEntriesOf(list, offered).flatMap(({ room }) => room ?? []);
    const roomAt = (id: string | undefined): HouseRoom | undefined =>
        id === undefined ? undefined : rooms.find(room => room.id === id || room.source === id);
    const rows = finds.map(find => {
        const taken = takenAs(find, list);
        const target = taken ? undefined : roomAt(find.room ?? choice.rooms[find.oid]);
        const ticked = target !== undefined && choice.ticked.has(find.oid);
        return { find, taken, target, ticked, shownIn: roomAt(taken ? taken.room : find.room) };
    });
    const toTake = rows.filter(({ ticked }) => ticked);
    const rowOf = ({ find, taken, ticked }: (typeof rows)[number]): FindRow => ({ find, taken, ticked });
    return {
        roomless: rows.filter(({ shownIn }) => !shownIn).map(rowOf),
        groups: rooms
            .map(room => ({ room, rows: rows.filter(({ shownIn }) => shownIn === room).map(rowOf) }))
            .filter(group => group.rows.length > 0),
        rooms,
        chosenRooms: choice.rooms,
        hasRooms: offered.length > 0,
        chosen: toTake.length,
        list: toTake.reduce(
            (grown, { find, target }) => (target ? withNewDevice(grown, target, deviceOf(find, idOf(find))) : grown),
            list,
        ),
    };
}
