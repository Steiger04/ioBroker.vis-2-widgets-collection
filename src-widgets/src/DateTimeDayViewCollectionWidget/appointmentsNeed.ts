/**
 * The room the appointments need in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/appointmentsNeed
 * @remarks
 * Counted with the lines the user has set up, not with what there is today: the size never follows the list.
 */
import { APPOINTMENT_COUNT } from '../lib/datetime/appointmentFields';
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { longestWhen } from '../lib/datetime/whenText';

import type { DayViewSettings, PartNeed } from './dayViewPart';

/**
 * The list at Maßstab 1, in px: the height of a line, the room above the first below a rule, the sizes of the Zeitangabe
 * and the title with the gap between them, and how much of a title must be seen.
 */
export const LIST = { line: 26, above: 6, when: 12, title: 13, gap: 10, leastTitle: 64 } as const;

/** What the texts of the list are drawn in. */
export const LIST_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'tabular-nums' } as const;

/** The longest Zeitangaben: one that ends in a date, one that ends in a time. */
export type AppointmentsText = 'whenDay' | 'whenTime';

/**
 * The texts the width of the list consists of.
 *
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @param settings.lang - The language.
 * @returns The texts.
 */
export const appointmentsTexts = ({ data, lang }: DayViewSettings): MeasuredTexts<AppointmentsText> => {
    // Read when they are drawn: there are no translations yet while the widget types load.
    const longest = (): ReturnType<typeof longestWhen> => longestWhen({ lang, hours: data.stundenformat });
    return {
        whenDay: {
            get texts() {
                return longest().whenDay;
            },
            font: LIST.when,
            sx: LIST_TEXT,
            fixed: 12.6,
        },
        whenTime: {
            get texts() {
                return longest().whenTime;
            },
            font: LIST.when,
            sx: LIST_TEXT,
            fixed: 10.8,
        },
    };
};

/** How many appointments the user has chosen; none without a Terminquelle. */
export const appointmentCount = ({ data, hasAppointments }: DayViewSettings): number =>
    hasAppointments
        ? Math.min(
              Math.max(Math.round(Number(data.termineAnzahl ?? APPOINTMENT_COUNT.standard)), APPOINTMENT_COUNT.min),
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
