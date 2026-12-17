/**
 * The Lage des Hauses by room (ADR-0147): what the devices of one room say together, for everything that shows a
 * room as one picture or one line.
 *
 * @module widgets/families/house/shared/roomSituations
 * @remarks
 * Several devices make one state: a room is lit as soon as one lamp burns, also one that „stays on“; its window is
 * as open as the most open one; one detector is enough for smoke. The good end of each — off, closed, no smoke — is
 * said only when every device of it has reported so and the list has no gaps: what is missing in it may stand there.
 * Without a connection only smoke is left of what was known.
 * Pure.
 */
import type { DeviceStateOf } from './deviceList';
import type { DeviceSituation, DeviceState, HouseSituation } from './houseSituation';

/** What the devices of a room say together. A state is missing where there is no device or nobody knows. */
export interface RoomSituation {
    readonly light?: DeviceStateOf<'light'>;
    /** The names of the lamps that burn where only such as „stay on“ do: a tap on the room does nothing to them. */
    readonly staying?: readonly string[];
    readonly window?: DeviceStateOf<'window'>;
    readonly smoke?: DeviceStateOf<'smoke'>;
    /** Whether it has a lamp, whatever that reports: a place outside is drawn with one only then. */
    readonly hasLamp?: true;
    /** How many of its devices report nothing readable. */
    readonly unreadable: number;
    /** How many of its lamps are off on nobody's word but the command. */
    readonly unconfirmed?: number;
    /** Whether the list has gaps, so that nothing good is said of the room. */
    readonly incomplete?: true;
    /** How many devices it has. */
    readonly devices: number;
}

/**
 * What the locks say together: `unknown` while one has not answered, or without a connection; `incomplete` where all
 * are locked, but one may be missing in the list.
 */
export type DoorSituation = DeviceStateOf<'lock'> | 'unreadable' | 'unknown' | 'incomplete';

/** The states of each Geräteart a room shows, the one that shows first in front; the last is the good end. */
export const SHOWN_FIRST = {
    light: ['on', 'off'],
    window: ['open', 'tilted', 'closed'],
    smoke: ['smoke', 'clear'],
} as const;

/**
 * What several devices say together: the first of the states that one of them reports, the good end only when all do.
 *
 * @param states - What each of them reports; `undefined`: nothing readable.
 * @param order - The states, the one that shows first in front, the good end last.
 * @returns The state; `undefined` while nobody knows.
 */
export function together<State extends DeviceState>(
    states: readonly (DeviceState | undefined)[],
    order: readonly State[],
): State | undefined {
    const found = order.find(state => states.includes(state));
    return found === order[order.length - 1] && states.includes(undefined) ? undefined : found;
}

/**
 * What the devices of each room say.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.devices - Its devices.
 * @param situation.unconfirmed - The lamps that have confirmed nothing.
 * @param situation.incomplete - Whether the list has gaps.
 * @param situation.current - Whether what they say is of now.
 * @returns The rooms that have a device, by their id.
 */
export function roomSituations({
    devices,
    unconfirmed,
    incomplete,
    current,
}: HouseSituation): ReadonlyMap<string, RoomSituation> {
    const byRoom = new Map<string, DeviceSituation[]>();
    for (const device of devices) {
        if (device.room) {
            const { id } = device.room;
            byRoom.set(id, [...(byRoom.get(id) ?? []), device]);
        }
    }
    const roomOf = (all: readonly DeviceSituation[]): RoomSituation => {
        // A device that is missing is one of which nobody knows.
        const missing = incomplete ? [undefined] : [];
        const ofKind = (kind: keyof typeof SHOWN_FIRST): (DeviceState | undefined)[] => [
            ...all.filter(({ device }) => device.kind === kind).map(({ state }) => state),
            ...missing,
        ];
        const light = current ? together(ofKind('light'), SHOWN_FIRST.light) : undefined;
        const window = current ? together(ofKind('window'), SHOWN_FIRST.window) : undefined;
        const burning = all.filter(({ device, state }) => device.kind === 'light' && state === 'on');
        const isStaying = burning.every(({ device }) => device.kind === 'light' && device.staysOn);
        const alarm = together(ofKind('smoke'), SHOWN_FIRST.smoke);
        const smoke = current || alarm === 'smoke' ? alarm : undefined;
        const doubtful = current ? all.filter(one => unconfirmed.includes(one)).length : 0;
        return {
            ...(light && { light }),
            ...(light === 'on' && isStaying && { staying: burning.map(({ device }) => device.name) }),
            ...(window && { window }),
            ...(smoke && { smoke }),
            ...(all.some(({ device }) => device.kind === 'light') && { hasLamp: true }),
            unreadable: current ? all.filter(({ state, pending }) => state === undefined && !pending).length : 0,
            ...(doubtful && { unconfirmed: doubtful }),
            ...(current && incomplete && { incomplete }),
            devices: all.length,
        };
    };
    return new Map([...byRoom].map(([id, all]) => [id, roomOf(all)]));
}

/**
 * What the locks of the front door say.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.devices - Its devices.
 * @param situation.incomplete - Whether the list has gaps.
 * @param situation.current - Whether what they say is of now.
 * @returns Their state; `undefined` without a lock.
 */
export function doorSituation({ devices, incomplete, current }: HouseSituation): DoorSituation | undefined {
    const locks = devices.filter(({ device }) => device.kind === 'lock');
    if (!locks.length) {
        return undefined;
    }
    if (!current) {
        return 'unknown';
    }
    if (locks.some(({ state }) => state === 'unlocked')) {
        return 'unlocked';
    }
    if (locks.some(({ pending }) => pending)) {
        return 'unknown';
    }
    if (locks.some(({ state }) => state === undefined)) {
        return 'unreadable';
    }
    return incomplete ? 'incomplete' : 'locked';
}
