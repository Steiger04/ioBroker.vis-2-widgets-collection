/**
 * What the Tagesring hands the family to say why it leaves something out and whether its Mini-Dialog exists
 * (`lib/datetime/leftOutReasons`): the Zählliste of its Darstellung, its stage rule and a short own pattern.
 *
 * @module DateTimeDayRingCollectionWidget/ringLeavingOut
 */
import type { LeavingOut } from '../lib/datetime/leftOutReasons';
import { RING_PARTS, type RingLeftOut } from './dayRingLeftOut';
import { dayRingPlan, dayRingStage, type DayRingInput } from './dayRingPlan';
import { dialPlan, dialStage } from './dialPlan';

/** The width of a short date in em: an own pattern no longer than that is never the reason. */
const SHORT_DATE = 9.6;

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

/** Whether the settings show the clock face; no box changes the Darstellung (ADR-0127). */
const showsDial = (input: DayRingInput): boolean => input.data.darstellung === 'zifferblatt';

/** What the Tagesring leaves out in a stage and box, in the Darstellung of its settings. */
export const DAY_RING_LEFT_OUT: LeavingOut<DayRingInput, RingLeftOut> = {
    stage: (box, input) => (showsDial(input) ? dialStage(box, input) : dayRingStage(box, input)),
    leftOut: (stage, box, input) =>
        showsDial(input) ? dialPlan(box, input, stage).leftOut : dayRingPlan(box, input, stage).leftOut,
    parts: RING_PARTS,
    withShortPattern,
};
