/**
 * The texts of the Tagesring whose widths its plan counts with, and how it writes its hours.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingTexts
 * @remarks
 * Counted with the widest of each, never with the time or the day it is: the size never follows the clock.
 */
import { longestDate, SHORT_DATE } from '@/widgets/families/datetime/shared/dateFormat';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import { LIGHT_PHASES } from './lightPhases';
import { polarNames } from '@/widgets/families/datetime/shared/sunTimes';
import type { MeasuredText, MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import {
    dateFormatOf,
    hasPeriod,
    timeFormatOf,
    timeTexts,
    type TimeAndDateSettings,
    type TimeText,
} from '@/widgets/families/datetime/shared/timeAndDate';
import { longestTimes } from '@/widgets/families/datetime/shared/timeOfDay';
import { translate } from '@/core/util/translate';
import { RING_HOURS } from './ringAxis';
import { LIGHT_PHASE_NAMES } from './ringLightPhases';

/** The sizes at Maßstab 1 the texts are measured in, in px. */
export const RING_FONTS = { time: 64, date: 15, hours: 13 } as const;

/** The size of the legend's Zeitangabe at Maßstab 1, in px. */
export const LEGEND_WHEN = 12;

/** Seconds, AM and PM beside hours and minutes: their size and the gap before each, in em of the time. */
export const TIME_ASIDE = { font: 0.36, gap: 0.08 } as const;

/** The line of the time in em: some fonts (Georgia) set digits a little below a line as high as the font. */
export const TIME_LINE = 1.08;

/** The line of the date and of the hours in em. */
export const TEXT_LINE = 1.3;

/** What date and hours are drawn in: the theme's regular weight, digits of one width. */
export const LABEL_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'lining-nums tabular-nums' } as const;

/** The sun line: the arrow before a time with the gap after it, and the gap between the two times, in em. */
export const SUN_LINE = { arrow: 1.1, gap: 1 } as const;

/**
 * The line of the current Lichtphase in place of the sun line: the dot in its colour before the name and the gap
 * after it, in em.
 */
export const PHASE_LINE = { dot: 0.6, gap: 0.4 } as const;

/**
 * The open symbol beside the date, where a tap opens the Mini-Dialog: the gap before it and its size, in em of the
 * date.
 */
export const OPEN_SIGN = { gap: 0.3, size: 1 } as const;

/** The widths the 24-hour ring and the clock face consist of. */
export type RingText = TimeText | 'date' | 'dateShort' | 'hours' | 'sunTime' | 'polarDay' | 'legendWhen';

/** The widths the Tagesring consists of: with the Lichtphasen the widest name of one. */
export type DayRingText = RingText | 'lightPhase';

/**
 * Writes an hour the ring names: two digits with 24 hours („06“), with 12 hours the number and the browser's word for
 * AM or PM where the language puts it („6 AM“).
 *
 * @param hour - The hour, 0 to 23.
 * @param settings - What the widget writes by.
 * @returns The text.
 */
export function hourText(hour: number, settings: TimeAndDateSettings): string {
    if (!hasPeriod(settings)) {
        return String(hour).padStart(2, '0');
    }
    const parts = formatterOf(settings.lang, { hour: 'numeric', hourCycle: 'h12', timeZone: 'UTC' }).formatToParts(
        Date.UTC(2026, 0, 1, hour),
    );
    const kept = parts.map(({ type }) => type === 'hour' || type === 'dayPeriod');
    // From the first to the last of number and word, with what the language puts between them, nothing around.
    return parts
        .slice(kept.indexOf(true), kept.lastIndexOf(true) + 1)
        .map(({ value }) => value)
        .join('');
}

/** The widest name of a Lichtphase, in the size of the date. */
export const LIGHT_PHASE_TEXT: MeasuredText = {
    texts: () => LIGHT_PHASES.map(phase => translate(LIGHT_PHASE_NAMES[phase])),
    font: RING_FONTS.date,
    sx: LABEL_TEXT,
    fixed: 13,
};

/**
 * The texts of the 24-hour ring and the clock face, without the Lichtphasen: what they measure.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const ringTexts = (settings: TimeAndDateSettings): MeasuredTexts<RingText> => ({
    ...timeTexts(settings, { digits: RING_FONTS.time, period: RING_FONTS.time * TIME_ASIDE.font }),
    date: { texts: () => longestDate(dateFormatOf(settings)), font: RING_FONTS.date, sx: LABEL_TEXT, fixed: 18 },
    dateShort: {
        texts: () => longestDate(dateFormatOf(settings, true)),
        font: RING_FONTS.date,
        sx: LABEL_TEXT,
        fixed: SHORT_DATE,
    },
    hours: {
        texts: () => RING_HOURS.map(hour => hourText(hour, settings)),
        font: RING_FONTS.hours,
        sx: LABEL_TEXT,
        // Two digits, or the number with AM or PM.
        fixed: hasPeriod(settings) ? 3 : 1.3,
    },
    // Sunrise and sunset in the size of the date, or the name of a polar day.
    sunTime: { texts: () => longestTimes(timeFormatOf(settings)), font: RING_FONTS.date, sx: LABEL_TEXT, fixed: 5 },
    polarDay: { texts: polarNames, font: RING_FONTS.date, sx: LABEL_TEXT, fixed: 10.8 },
    // The widest Zeitangabe of the legend: a time of today, or until when one lasts („bis 15:30“).
    legendWhen: {
        texts: () => [[translate('datetime_bis', '')], longestTimes(timeFormatOf(settings))],
        font: LEGEND_WHEN,
        sx: LABEL_TEXT,
        fixed: 6.5,
    },
});

/**
 * The texts of the Tagesring, the widest Lichtphase among them: what its plan counts with.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const dayRingTexts = (settings: TimeAndDateSettings): MeasuredTexts<DayRingText> => ({
    ...ringTexts(settings),
    lightPhase: LIGHT_PHASE_TEXT,
});
