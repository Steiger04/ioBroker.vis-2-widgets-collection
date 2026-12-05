/**
 * Why the Tagesblick leaves something out: its Ansicht, a long Datumsmuster or its size.
 *
 * @module DateTimeDayViewCollectionWidget/leftOutReasons
 * @remarks
 * Found by asking its plan what it would leave out without the reason. Pure.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import type { LeftOut } from './dayViewLeftOut';
import type { DayViewInput } from './dayViewPart';
import { dayViewPlan, dayViewStage } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';

/** How much of each part is left out: 1, or 0 where it is not; of the appointments how many. */
export type LeftOutCounts = Readonly<Record<keyof LeftOut, number>>;

/** What is left out for each reason; what several have a part in counts for the last. */
export interface LeftOutReasons {
    readonly ansicht: LeftOutCounts;
    readonly muster: LeftOutCounts;
    readonly groesse: LeftOutCounts;
}

/** Puts together, part by part, what two leave out. */
const combined = (
    one: LeftOut | LeftOutCounts,
    other: LeftOut | LeftOutCounts,
    combine: (one: number, other: number) => number,
): LeftOutCounts =>
    Object.fromEntries(
        Object.entries(one).map(([part, gone]) => [part, combine(Number(gone), Number(other[part as keyof LeftOut]))]),
    ) as LeftOutCounts;

const inBoth = (one: LeftOut | LeftOutCounts, other: LeftOut): LeftOutCounts => combined(one, other, Math.min);

/** What the first leaves out more than the second. */
const beyond = (one: LeftOut | LeftOutCounts, other: LeftOutCounts): LeftOutCounts =>
    combined(one, other, (more, less) => more - less);

/** The settings with a pattern no longer than a short date. */
function withShortPattern(input: DayViewInput): DayViewInput {
    const { date } = input.textWidths;
    const short = fixedTextWidths(dayViewTexts(input)).dateShort;
    return { ...input, textWidths: { ...input.textWidths, date: Math.min(date, short) } };
}

/**
 * What is left out, by its reasons.
 *
 * @param leftOut - What is left out.
 * @param stage - The stage it is drawn in.
 * @param box - The box it is drawn in.
 * @param input - The settings and the widths of the texts.
 * @returns It by its reasons.
 */
export function leftOutReasons(
    leftOut: LeftOut,
    stage: SizeStage,
    box: MeasuredBox,
    input: DayViewInput,
): LeftOutReasons {
    // The tile has a box of its own, and no Ansicht leads to it.
    const without = (changed: DayViewInput): LeftOut =>
        dayViewPlan(stage === 'mini' ? stage : dayViewStage(box, changed), box, changed).leftOut;
    const despiteView = inBoth(leftOut, without(input));
    const despitePattern =
        input.data.datumsformat === 'muster' ? inBoth(despiteView, without(withShortPattern(input))) : despiteView;
    return {
        ansicht: beyond(leftOut, despiteView),
        muster: beyond(despiteView, despitePattern),
        groesse: despitePattern,
    };
}
