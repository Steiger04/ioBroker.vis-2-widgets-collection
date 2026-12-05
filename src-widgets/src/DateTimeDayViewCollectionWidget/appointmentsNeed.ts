/**
 * The room the appointments need in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/appointmentsNeed
 * @remarks
 * Counted with the lines the user has set up, not with what there is today: the size never follows the list.
 */
import { APPOINTMENT_COUNT } from '../lib/datetime/appointmentFields';
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { timeFormatOf } from '../lib/datetime/timeAndDate';
import { longestWhen } from '../lib/datetime/whenText';
import optionalNumber from '../lib/helper/optionalNumber';

import { LINE_TEXT, type DayViewSettings, type PartNeed } from './dayViewPart';

/**
 * The list at Maßstab 1, in px: the height of a line, the room above the first below a rule, the sizes of the Zeitangabe
 * and the title with the gap between them, and how much of a title must be seen.
 */
export const LIST = { line: 26, above: 6, when: 12, title: 13, gap: 10, leastTitle: 64 } as const;

/** The longest Zeitangaben: one that ends in a date, one that ends in a time. */
export type AppointmentsText = 'whenDay' | 'whenTime';

/**
 * The texts the width of the list consists of.
 *
 * @param settings - The settings.
 * @returns The texts.
 */
export const appointmentsTexts = (settings: DayViewSettings): MeasuredTexts<AppointmentsText> => ({
    whenDay: {
        texts: () => longestWhen(timeFormatOf(settings)).whenDay,
        font: LIST.when,
        sx: LINE_TEXT,
        fixed: 12.6,
    },
    whenTime: {
        texts: () => longestWhen(timeFormatOf(settings)).whenTime,
        font: LIST.when,
        sx: LINE_TEXT,
        fixed: 10.8,
    },
});

/** How many appointments the user has chosen; none without a Terminquelle. */
export const appointmentCount = ({ data, hasAppointments }: DayViewSettings): number =>
    hasAppointments
        ? Math.min(
              Math.max(
                  Math.round(optionalNumber(data.termineAnzahl) ?? APPOINTMENT_COUNT.standard),
                  APPOINTMENT_COUNT.min,
              ),
              APPOINTMENT_COUNT.max,
          )
        : 0;

/** The room the list needs. */
export const appointmentsNeed: PartNeed = ({ scale, shown: { lines }, below, input }) => {
    const { whenDay, whenTime } = input.textWidths;
    return lines
        ? {
              width: scale * (Math.max(whenDay, whenTime) * LIST.when + LIST.gap + LIST.leastTitle),
              height: scale * ((below ? LIST.above : 0) + lines * LIST.line),
              grows: true,
          }
        : undefined;
};
