/**
 * The valves of the garden that nobody may overlook (ADR-0147): the one place that says which water is not in order, for
 * every widget of the family.
 *
 * @module widgets/families/house/shared/valves
 * @remarks
 * Guard rail „water is never glossed over“: while a valve does not answer, runs too long or reports nothing readable, no
 * widget says that all is well. Water that runs as it should, or is being started or stopped, is nothing of the kind.
 *
 * „Too long“ is what the user has said for the Beet (`tooLongAfter`), counted from when its valve reports to be open,
 * whoever opened it: this widget, a schedule or a hand at the tap. It stays so until the valve says that it is closed.
 * Where nobody knows since when it is open, nothing is judged.
 *
 * Pure.
 */
import type { BedSituation, ReportedBed } from './gardenSituation';
import { isOverdue } from './waterStatus';

const MINUTE = 60_000;

/** Why the water of a Beet is not in order. */
export type ValveTrouble =
    /** Its valve did not answer: the water may be running. */
    | 'unclear'
    /** It runs for longer than the user wants it to. */
    | 'tooLong';

/** A valve that is open when it should not be, or may be. */
export interface OpenValve {
    readonly bed: BedSituation;
    readonly why: ValveTrouble;
}

/** The Beete whose water has gone past its time, by their ids. */
export interface LateWater {
    /** Those that should have closed by now: they were told so. */
    readonly overdue: ReadonlySet<string>;
    /** Those that run too long. */
    readonly tooLong: ReadonlySet<string>;
}

/** Nothing has gone past its time. */
export const NOTHING_LATE: LateWater = { overdue: new Set(), tooLong: new Set() };

/** The valves nobody may overlook. */
export interface ValvesSituation {
    /** Those that are open when they should not be, or may be: first those that do not answer. */
    readonly open: readonly OpenValve[];
    /** The Beete whose valve reports nothing readable, but for those in {@link open}. */
    readonly unreadable: readonly BedSituation[];
}

/**
 * Whether a valve does not answer, runs too long or can not be read.
 *
 * @param valves - The valves.
 * @param valves.open - Those that are open when they should not be, or may be.
 * @param valves.unreadable - Those that report nothing readable.
 * @returns Whether one does.
 */
export const hasTrouble = ({ open, unreadable }: ValvesSituation): boolean => open.length + unreadable.length > 0;

/**
 * Whether the water of a Beet runs too long.
 *
 * @param bed - The Beet.
 * @param bed.water - Its water.
 * @param bed.device - The device of the list.
 * @param now - The current time (ms).
 * @returns Whether it does.
 */
export const isTooLong = ({ water, device }: Pick<ReportedBed, 'water' | 'device'>, now: number): boolean =>
    water.kind === 'open' && !!water.since && now - water.since >= device.tooLongAfter * MINUTE;

/**
 * Which water has gone past its time.
 *
 * @param beds - The Beete.
 * @param now - The current time (ms).
 * @returns Their ids.
 */
export function lateWaterAt(beds: readonly ReportedBed[], now: number): LateWater {
    const idsOf = (is: (bed: ReportedBed, now: number) => boolean): ReadonlySet<string> =>
        new Set(beds.filter(bed => is(bed, now)).map(({ device }) => device.id));
    return { overdue: idsOf(isOverdue), tooLong: idsOf(isTooLong) };
}

/**
 * The valves nobody may overlook.
 *
 * @param beds - The Beete.
 * @param late - What has gone past its time.
 * @param late.tooLong - The Beete whose water runs too long, those too that were told to close and have not yet.
 * @returns They.
 */
export function valvesOf(beds: readonly BedSituation[], { tooLong }: Pick<LateWater, 'tooLong'>): ValvesSituation {
    const open = beds.flatMap((bed): OpenValve[] => {
        const { status, device } = bed;
        const why = status.kind === 'unclear' ? status.kind : tooLong.has(device.id) ? 'tooLong' : undefined;
        return why ? [{ bed, why }] : [];
    });
    const named = new Set(open.map(({ bed }) => bed));
    return {
        open: [...open.filter(({ why }) => why === 'unclear'), ...open.filter(({ why }) => why === 'tooLong')],
        unreadable: beds.filter(bed => bed.water.kind === 'unreadable' && !named.has(bed)),
    };
}
