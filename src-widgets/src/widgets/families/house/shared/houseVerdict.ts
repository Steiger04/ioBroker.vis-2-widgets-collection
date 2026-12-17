/**
 * What can be said of the house as a whole (ADR-0147): the one judgement behind what a widget says, before any words.
 *
 * @module widgets/families/house/shared/houseVerdict
 * @remarks
 * Guard rail „no false reassurance“: the Lage (`houseSituation`) alone decides whether the house is calm; here stands what
 * it is when it is not, and what of it comes first. How a widget says it is its own: in one word (`houseBrief`), in a line
 * (`houseTexts`), before sleep or at the door.
 *
 * A gap in the list goes before the reading: it is certain and stays, the reading passes. Pure.
 */
import { OPEN_KINDS, type HouseSituation, type OpenKind } from './houseSituation';
import { hasTrouble } from './valves';

/** What keeps the good end of some devices from being certain. */
export interface Doubts {
    /** How many report nothing readable. */
    readonly unreadable?: number;
    /** How many lamps have confirmed nothing. */
    readonly unconfirmed?: number;
    /** Whether the list itself has gaps. */
    readonly incomplete?: boolean;
}

/** What can be said of a house. */
export interface HouseVerdict {
    /**
     * What comes first, in this order: `notSetUp`: the list names nothing to speak of. `smoke`. `disconnected`: what is
     * known is of before. `open`: something is open, or water runs that should not or may be running. `doubt`: something
     * can not be relied on ({@link doubts}). `reading`: something has not answered yet. `calm`: all is closed and off, as
     * every device has said. `nothing`: there is nothing that could be open.
     */
    readonly says: 'notSetUp' | 'smoke' | 'disconnected' | 'open' | 'doubt' | 'reading' | 'calm' | 'nothing';
    /** How many devices are open, with the valves that should not be, or may be. */
    readonly open: number;
    /** What can not be relied on of what the calm needs: the devices of the house, the valves, the list itself. */
    readonly doubts: Required<Doubts>;
    /** How much keeps the house from being calm: what is open, in doubt or still to be read. */
    readonly left: number;
    /** Whether the list names something that could be open, or a valve is in trouble. */
    readonly isWatched: boolean;
}

/** How many valves have not answered yet: their water may be running. */
const awaitedValves = ({ garden }: HouseSituation): number =>
    garden.beds.filter(({ water }) => water.kind === 'pending').length;

/**
 * Judges the house.
 *
 * @param situation - The Lage des Hauses.
 * @returns What can be said of it.
 */
export function houseVerdict(situation: HouseSituation): HouseVerdict {
    const { devices, counts, incomplete, smoke, current, loading, calm, garden } = situation;
    const { valves } = garden;
    const open = situation.open.length + valves.open.length;
    const unreadable = situation.unreadable.length + valves.unreadable.length;
    const unconfirmed = situation.unconfirmed.length;
    const awaited = devices.filter(({ pending }) => pending).length + awaitedValves(situation);
    const says = ((): HouseVerdict['says'] => {
        if (!devices.length && !incomplete && !hasTrouble(valves)) {
            return 'notSetUp';
        }
        if (smoke.length) {
            return 'smoke';
        }
        if (!current) {
            return 'disconnected';
        }
        if (open) {
            return 'open';
        }
        if (unreadable || unconfirmed || incomplete) {
            return 'doubt';
        }
        return loading ? 'reading' : calm ? 'calm' : 'nothing';
    })();
    return {
        says,
        open,
        doubts: { unreadable, unconfirmed, incomplete },
        left: open + unreadable + unconfirmed + awaited + (incomplete ? 1 : 0),
        isWatched: OPEN_KINDS.some(kind => counts[kind].total > 0) || hasTrouble(valves),
    };
}

/**
 * Whether everything of some Gerätearten is closed or off, as each of their devices has said, and no water may be
 * running: whatever else is open.
 *
 * @param situation - The Lage des Hauses.
 * @param kinds - The Gerätearten.
 * @returns Whether it is; not without a device of them.
 */
export function isAllOff(situation: HouseSituation, kinds: readonly OpenKind[]): boolean {
    const { counts, current, incomplete, garden } = situation;
    const some = kinds.map(kind => counts[kind]);
    return (
        current &&
        !incomplete &&
        !hasTrouble(garden.valves) &&
        !awaitedValves(situation) &&
        some.some(({ total }) => total > 0) &&
        some.every(({ open, unreadable, unknown, unconfirmed }) => !(open + unreadable + unknown + unconfirmed))
    );
}
