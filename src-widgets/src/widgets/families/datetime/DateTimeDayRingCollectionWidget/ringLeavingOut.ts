/**
 * What the Tagesring hands the family to say why it leaves something out and whether its Mini-Dialog exists
 * (`widgets/families/datetime/shared/leftOutReasons`): the Zählliste of its Darstellung, its stage rule and a short own pattern.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringLeavingOut
 */
import { withShortDate, type LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import { RING_PARTS, type RingLeftOut } from './dayRingLeftOut';
import { dayRingPlan, dayRingStage, type DayRingInput } from './dayRingPlan';
import { dialPlan, dialStage } from './dialPlan';

/** Whether the settings show the clock face; no box changes the Darstellung (ADR-0127). */
const showsDial = (input: DayRingInput): boolean => input.data.darstellung === 'zifferblatt';

/** What the Tagesring leaves out in a stage and box, in the Darstellung of its settings. */
export const DAY_RING_LEFT_OUT: LeavingOut<DayRingInput, RingLeftOut> = {
    stage: (box, input) => (showsDial(input) ? dialStage(box, input) : dayRingStage(box, input)),
    leftOut: (stage, box, input) =>
        showsDial(input) ? dialPlan(box, input, stage).leftOut : dayRingPlan(box, input, stage).leftOut,
    parts: RING_PARTS,
    // An own pattern no longer than a short date is never the reason, in either form of the date.
    withShortPattern: input => withShortDate(input, ['date', 'dateShort']),
};
