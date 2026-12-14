/**
 * The texts of the Tagesblick whose widths its plan counts with.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewTexts
 */
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import type { TimeText } from '@/widgets/families/datetime/shared/timeAndDate';
import { appointmentsTexts, type AppointmentsText } from './appointmentsNeed';
import { clockTexts } from './clockNeed';
import { dateTexts, type DateText } from './dateNeed';
import type { DayViewSettings } from './dayViewPart';
import { sunTexts, type SunText } from './sunNeed';

/** The names of the texts. */
export type DayViewText = AppointmentsText | DateText | SunText | TimeText;

/**
 * The texts of all parts.
 *
 * @param settings - The settings.
 * @returns The texts by name.
 */
export const dayViewTexts = (settings: DayViewSettings): MeasuredTexts<DayViewText> => ({
    ...clockTexts(settings),
    ...dateTexts(settings),
    ...sunTexts(settings),
    ...appointmentsTexts(settings),
});
