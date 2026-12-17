/**
 * What a house widget can do with its devices now (ADR-0147): which lamps and locks a room, a device, the front door
 * or „Alles aus“ stands for, and what becomes of them.
 *
 * @module widgets/families/house/shared/houseActions
 * @remarks
 * An action takes only devices that can be brought into the state (`deviceCommands`) and are not known to be in it
 * already. „Alles aus“ also stands for those that have not answered yet: each is looked at when its turn comes, and one
 * that could not be told by then is named, never passed over. A lamp that „stays on“ belongs to none. One lamp on is enough for a room to go out as a whole, else it goes
 * on. The front door is locked as long as one of its locks has not reported that it is; unlocked only when all have,
 * the list allows it and the user says yes when asked.
 *
 * While smoke is reported nothing is switched off and nothing is locked: the way out stays lit and open.
 * Without a connection nothing is done at all. Pure.
 */
import type { DeviceList } from './deviceList';
import { commandOf, type CommandedState } from './deviceCommands';
import type { DeviceSituation, HouseSituation } from './houseSituation';

/** What an action brings about. */
export type Deed = 'on' | 'off' | 'lock' | 'unlock';

/** What keeps an action from running now. */
export type Hindrance = 'smoke' | 'connection' | 'busy';

/** What an action does with which devices. */
export interface ActionPlan {
    readonly does: Deed;
    /** The devices it brings into a state, in their order: lamps before locks. */
    readonly targets: readonly { readonly device: DeviceSituation; readonly to: CommandedState }[];
    /** Whether it can be taken back: „Alles aus“, not a single room. */
    readonly undoable?: true;
}

/** The house an action is planned in. */
export interface OperatedHouse {
    readonly list: Pick<DeviceList, 'unlockAllowed'>;
    readonly situation: HouseSituation;
}

/** How far „Alles aus“ goes: the lamps and the front door, or the lamps only. */
export type OffScope = 'house' | 'lights';

/** The lamps the family operates. */
const lampsOf = (devices: readonly DeviceSituation[]): DeviceSituation[] =>
    devices.filter(({ device }) => device.kind === 'light' && !device.staysOn);
const locksOf = (devices: readonly DeviceSituation[]): DeviceSituation[] =>
    devices.filter(({ device }) => device.kind === 'lock');

/** Those of some devices that are to be brought into a state, and can be. */
const targetsFor = (
    some: readonly DeviceSituation[],
    to: CommandedState,
    { devices }: HouseSituation,
): ActionPlan['targets'] =>
    some
        .filter(device => !device.pending && device.state !== to && commandOf(device, to, { devices }))
        .map(device => ({ device, to }));

const plan = (does: Deed, targets: ActionPlan['targets']): ActionPlan | undefined =>
    targets.length ? { does, targets } : undefined;

/** What a tap on some lamps does: out when one that can be switched is on, else on. */
function lampsPlan(lamps: readonly DeviceSituation[], situation: HouseSituation): ActionPlan | undefined {
    const operable = lamps.filter(lamp => commandOf(lamp, 'off', situation) || commandOf(lamp, 'on', situation));
    return operable.some(({ state }) => state === 'on')
        ? plan('off', targetsFor(operable, 'off', situation))
        : plan('on', targetsFor(operable, 'on', situation));
}

/** What a tap on some locks does: lock them as long as one is not, else unlock them where that is allowed. */
function locksPlan(
    locks: readonly DeviceSituation[],
    { list: { unlockAllowed }, situation }: OperatedHouse,
): ActionPlan | undefined {
    if (locks.some(({ state }) => state !== 'locked')) {
        return plan('lock', targetsFor(locks, 'locked', situation));
    }
    return unlockAllowed ? plan('unlock', targetsFor(locks, 'unlocked', situation)) : undefined;
}

/**
 * What a tap on a room does with its light.
 *
 * @param house - The house.
 * @param house.situation - Its Lage.
 * @param room - The id of the room.
 * @returns The plan; `undefined` without a lamp that can be operated.
 */
export const roomPlan = ({ situation }: OperatedHouse, room: string): ActionPlan | undefined =>
    lampsPlan(
        lampsOf(situation.devices).filter(device => device.room?.id === room),
        situation,
    );

/**
 * What a tap on one device does.
 *
 * @param house - The house.
 * @param id - The id of the device.
 * @returns The plan; `undefined` when it can not be operated.
 */
export function devicePlan(house: OperatedHouse, id: string): ActionPlan | undefined {
    const one = house.situation.devices.filter(({ device }) => device.id === id);
    return lampsPlan(lampsOf(one), house.situation) ?? (locksOf(one).length ? locksPlan(one, house) : undefined);
}

/**
 * What a tap on the front door does.
 *
 * @param house - The house.
 * @returns The plan; `undefined` when it can not be operated.
 */
export const doorPlan = (house: OperatedHouse): ActionPlan | undefined => {
    const locks = locksOf(house.situation.devices);
    return locks.length ? locksPlan(locks, house) : undefined;
};

/**
 * What „Alles aus“ does.
 *
 * @param house - The house.
 * @param house.situation - Its Lage.
 * @param scope - How far it goes.
 * @returns The plan; `undefined` when there is nothing it could do, as far as the devices have answered.
 */
export function offPlan({ situation }: OperatedHouse, scope: OffScope): ActionPlan | undefined {
    const { devices } = situation;
    const meant = [
        ...lampsOf(devices).map(device => ({ device, to: 'off' as const })),
        ...(scope === 'house' ? locksOf(devices).map(device => ({ device, to: 'locked' as const })) : []),
    ];
    const targets = meant.filter(({ device, to }) => device.pending || targetsFor([device], to, situation).length);
    const isKnown = targets.some(({ device }) => !device.pending);
    return isKnown ? { does: 'off', targets, undoable: true } : undefined;
}

/**
 * What keeps a device from being brought into a state now.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.current - Whether the connection stands.
 * @param situation.smoke - The detectors that report smoke.
 * @param to - The state.
 * @returns The hindrance; `undefined` when there is none.
 */
export const hindranceOf = ({ current, smoke }: HouseSituation, to: CommandedState): Hindrance | undefined =>
    !current ? 'connection' : smoke.length && (to === 'off' || to === 'locked') ? 'smoke' : undefined;
