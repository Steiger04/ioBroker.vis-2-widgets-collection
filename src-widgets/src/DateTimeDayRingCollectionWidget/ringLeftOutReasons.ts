/**
 * Why the Tagesring leaves something out: its Ansicht, a long own pattern or its size.
 *
 * @module DateTimeDayRingCollectionWidget/ringLeftOutReasons
 * @remarks
 * Found by asking its plan what it would leave out without the reason, as the Tagesblick does. Pure.
 */
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import type { RingLeftOut } from './dayRingLeftOut';
import { dayRingPlan, dayRingStage, type DayRingInput } from './dayRingPlan';
import { dialPlan, dialStage } from './dialPlan';

/** The width of a short date in em: an own pattern no longer than that is never the reason. */
const SHORT_DATE = 9.6;

/** How much of each part is left out: 1, or 0 where it is not; of the lines of the legend how many. */
export type RingLeftOutCounts = Readonly<Record<keyof RingLeftOut, number>>;

/** What is left out for each reason; what several have a part in counts for the last. */
export interface RingLeftOutReasons {
    readonly ansicht: RingLeftOutCounts;
    readonly muster: RingLeftOutCounts;
    readonly groesse: RingLeftOutCounts;
}

/** Puts together, part by part, what two leave out. */
const combined = (
    one: RingLeftOut | RingLeftOutCounts,
    other: RingLeftOut | RingLeftOutCounts,
    combine: (one: number, other: number) => number,
): RingLeftOutCounts =>
    Object.fromEntries(
        Object.entries(one).map(([part, gone]) => [
            part,
            combine(Number(gone), Number(other[part as keyof RingLeftOut])),
        ]),
    ) as RingLeftOutCounts;

/** What both leave out. */
const inBoth = (one: RingLeftOut | RingLeftOutCounts, other: RingLeftOut): RingLeftOutCounts =>
    combined(one, other, Math.min);

/** What the first leaves out more than the second. */
const beyond = (one: RingLeftOut | RingLeftOutCounts, other: RingLeftOutCounts): RingLeftOutCounts =>
    combined(one, other, (more, less) => more - less);

/** The settings with an own pattern no longer than a short date; another format stays as it is. */
const withShortPattern = (input: DayRingInput): DayRingInput =>
    input.data.datumsformat === 'muster'
        ? {
              ...input,
              textWidths: {
                  ...input.textWidths,
                  date: Math.min(input.textWidths.date, SHORT_DATE),
                  dateShort: Math.min(input.textWidths.dateShort, SHORT_DATE),
              },
          }
        : input;

/**
 * What is left out in a stage and box, in the Darstellung of the settings.
 *
 * @param stage - The stage it is drawn in.
 * @param box - The box it is drawn in.
 * @param input - The settings and the widths of the texts.
 * @returns What is left out.
 */
export const ringLeftOutIn = (stage: SizeStage, box: MeasuredBox, input: DayRingInput): RingLeftOut =>
    input.data.darstellung === 'zifferblatt'
        ? dialPlan(box, input, stage).leftOut
        : dayRingPlan(box, input, stage).leftOut;

/**
 * What is left out, by its reasons.
 *
 * @param stage - The stage it is drawn in.
 * @param box - The box it is drawn in.
 * @param input - The settings and the widths of the texts.
 * @returns It by its reasons.
 */
export function ringLeftOutReasons(stage: SizeStage, box: MeasuredBox, input: DayRingInput): RingLeftOutReasons {
    const stageOf = input.data.darstellung === 'zifferblatt' ? dialStage : dayRingStage;
    // The tile has a box of its own, and no Ansicht leads to it.
    const without = (changed: DayRingInput): RingLeftOut =>
        ringLeftOutIn(stage === 'mini' ? stage : stageOf(box, changed), box, changed);
    const leftOut = ringLeftOutIn(stage, box, input);
    const despiteView = inBoth(leftOut, without(input));
    const despitePattern = inBoth(despiteView, without(withShortPattern(input)));
    return {
        ansicht: beyond(leftOut, despiteView),
        muster: beyond(despiteView, despitePattern),
        groesse: despitePattern,
    };
}
