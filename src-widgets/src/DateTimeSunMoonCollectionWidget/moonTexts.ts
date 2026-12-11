/**
 * The texts of the Darstellung Mond whose widths its plan counts with, and the line of its light.
 *
 * @module DateTimeSunMoonCollectionWidget/moonTexts
 * @remarks
 * Counted with the widest of each, never with the moon of the day: the size never follows the sky.
 */
import { longestDate } from '../lib/datetime/dateFormat';
import { moonWord, moonWords } from '../lib/datetime/moonWords';
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { dateFormatOf, timeFormatOf, type TimeAndDateSettings } from '../lib/datetime/timeAndDate';
import { longestTimes } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';
import { ageText, litText } from './moonFacts';

/** The sizes of the texts at Maßstab 1, in px: the phase name, every other line. */
export const MOON_FONTS = { name: 22, line: 13 } as const;

/** The line of the phase name and of every other line, in em. */
export const MOON_LINES = { name: 1.2, line: 1.35 } as const;

/** What the lines are drawn in: digits of one width; the phase name and the names of the next phases a little heavier. */
export const LINE_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'lining-nums tabular-nums' } as const;

/** The weight of the phase name and of the names of the next phases. */
export const NAME_TEXT = { fontWeight: 'fontWeightMedium', fontVariantNumeric: 'lining-nums tabular-nums' } as const;

/**
 * The line of moonrise and moonset: the arrow before a time with the gap after it, and the gap between the two, in em;
 * the gap between the name and the date of a next phase, in em.
 */
export const TIMES_LINE = { arrow: 1.1, gap: 1, phaseGap: 0.5 } as const;

/** The widths the Darstellung Mond consists of. */
export type MoonText = 'name' | 'light' | 'moonTime' | 'noMoonTime' | 'allDay' | 'phaseWord' | 'phaseDate';

/**
 * The line of the light: how much is lit, and the age.
 *
 * @param lit - How much is lit, written.
 * @param age - The age, written.
 * @returns E.g. „73 % beleuchtet · Tag 12 von 29,5“.
 */
export const lightLine = (lit: string, age: string): string => `${translate('datetime_mond_beleuchtet', lit)} · ${age}`;

/**
 * The texts of the Darstellung Mond.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const moonTexts = (settings: TimeAndDateSettings): MeasuredTexts<MoonText> => ({
    name: { texts: moonWords, font: MOON_FONTS.name, sx: NAME_TEXT, fixed: 10.5 },
    // The widest: all of it lit, on the last day of the cycle.
    light: {
        texts: () => [lightLine(litText(1, settings.lang), ageText(29.4, settings.lang))],
        font: MOON_FONTS.line,
        sx: LINE_TEXT,
        fixed: 14.5,
    },
    moonTime: { texts: () => longestTimes(timeFormatOf(settings)), font: MOON_FONTS.line, sx: LINE_TEXT, fixed: 5 },
    noMoonTime: {
        texts: () => [translate('datetime_kein_mondaufgang'), translate('datetime_kein_monduntergang')],
        font: MOON_FONTS.line,
        sx: LINE_TEXT,
        fixed: 7.5,
    },
    allDay: {
        texts: () => [translate('datetime_mond_ganztags_auf'), translate('datetime_mond_ganztags_unter')],
        font: MOON_FONTS.line,
        sx: LINE_TEXT,
        fixed: 13,
    },
    phaseWord: {
        texts: () => [moonWord('full'), moonWord('new')],
        font: MOON_FONTS.line,
        sx: NAME_TEXT,
        fixed: 5.5,
    },
    phaseDate: { texts: () => longestDate(dateFormatOf(settings)), font: MOON_FONTS.line, sx: LINE_TEXT, fixed: 18 },
});
