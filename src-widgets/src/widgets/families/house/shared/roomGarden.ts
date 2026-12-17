/**
 * The garden devices of one room (ADR-0147): what its water and its mowers say together, for everything that shows a room
 * outside the walls.
 *
 * @module widgets/families/house/shared/roomGarden
 * @remarks
 * The counterpart of `roomSituations` for the garden. Only the devices of the room: what belongs to another one is not
 * drawn here. Guard rail „water is never glossed over“: water that may be running is there as well, water that is off only
 * once every valve of the room has reported so. Without a connection nothing is left of what was known.
 *
 * Pure.
 */
import type { HouseSituation } from './houseSituation';
import type { MowerState } from './gardenDevices';
import { isStuck, mowerState, type MowerSituation } from './mowerSituation';
import { wateredBeds, type WateredBed } from './valves';
import type { OperatedWater, WaterStatus } from './waterStatus';

/** What is said of the water of a room, the trouble first. */
export type RoomWater = 'unclear' | 'tooLong' | 'unreadable' | 'running' | 'opening' | 'closing' | 'waiting' | 'off';

/** The garden of a room. */
export interface RoomGarden {
    /** Where the water that is to be seen stands; none while no water runs or may be running. */
    readonly seen?: WaterStatus['kind'];
    /** What there is to say of its water: nothing without a valve, or while nobody knows. */
    readonly water: readonly RoomWater[];
    /** The Beete of the room that have water, as far as something is known of now. */
    readonly watered: readonly WateredBed[];
    /** How many Beete it has. */
    readonly beds: number;
    /** The mowers of the room as far as something is known of now, in the order of the list. */
    readonly mowers: readonly MowerSituation[];
    /** What the mower does that is drawn, the one that is stuck first; none without a mower. */
    readonly mower?: MowerState | 'unknown';
    /** Whether something of it is in doubt. */
    readonly unsure: boolean;
}

/** The water that is to be seen, the one that counts most first. */
const SEEN = ['running', 'unclear', 'closing', 'opening'] as const;

/** A mower of which nothing is known. */
const UNKNOWN_MOWER: Pick<MowerSituation, 'activity'> = { activity: { kind: 'pending' } };

/** What there is to say of some water. */
function waterOfRoom(beds: readonly WateredBed[], incomplete: boolean): readonly RoomWater[] {
    const has = (kind: WaterStatus['kind']): boolean => beds.some(({ status }) => status.kind === kind);
    const trouble = [
        ...(has('unclear') ? (['unclear'] as const) : []),
        ...(beds.some(({ tooLong }) => tooLong) ? (['tooLong'] as const) : []),
        ...(has('unreadable') ? (['unreadable'] as const) : []),
    ];
    const goesOn = (['running', 'opening', 'closing', 'waiting'] as const).find(kind =>
        beds.some(({ status, tooLong }) => status.kind === kind && !tooLong),
    );
    const isOff = beds.length > 0 && !incomplete && beds.every(({ status }) => status.kind === 'off');
    return [...trouble, ...(goesOn ? [goesOn] : []), ...(isOff ? (['off'] as const) : [])];
}

/**
 * What the garden devices of a room say.
 *
 * @param situation - The Lage des Hauses.
 * @param situation.garden - Its garden.
 * @param situation.current - Whether what the valves say is of now.
 * @param situation.incomplete - Whether the list has gaps.
 * @param room - The id of the room.
 * @param operated - Where operating the garden stands.
 * @returns The garden of the room; `undefined` without a garden device.
 */
export function roomGarden(
    { garden, current, incomplete }: Pick<HouseSituation, 'garden' | 'current' | 'incomplete'>,
    room: string,
    operated: OperatedWater,
): RoomGarden | undefined {
    const inRoom = <T extends { readonly device: { readonly room: string } }>(all: readonly T[]): readonly T[] =>
        all.filter(({ device }) => device.room === room);
    const beds = inRoom(garden.beds);
    const mowers = inRoom(garden.mowers);
    if (!beds.length && !mowers.length && !inRoom(garden.barrels).length) {
        return undefined;
    }
    const watered = current ? wateredBeds({ beds, valves: garden.valves }, operated) : [];
    const seen = SEEN.find(kind => watered.some(({ status }) => status.kind === kind));
    const water = waterOfRoom(watered, incomplete);
    const known = garden.current ? mowers : [];
    return {
        ...(seen ? { seen } : {}),
        water,
        watered,
        beds: beds.length,
        mowers: known,
        ...(mowers.length ? { mower: mowerState(known.find(isStuck) ?? known[0] ?? UNKNOWN_MOWER) ?? 'unknown' } : {}),
        unsure:
            water.includes('unclear') ||
            water.includes('unreadable') ||
            known.some(({ activity }) => activity.kind === 'unreadable'),
    };
}
