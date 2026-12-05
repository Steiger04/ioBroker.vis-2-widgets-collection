/**
 * The room the time of day needs in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/clockNeed
 * @remarks
 * Counted with two digits in each place, not with the time it is: the size never follows the clock.
 */
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { timeOfDayParts, type TimeOfDayParts } from '../lib/datetime/timeOfDay';

import type { DayViewSettings, PartNeed } from './dayViewPart';

/** The size of hours and minutes at Maßstab 1, in px. */
const CLOCK_FONT = 64;

/** Seconds, AM and PM beside the hours: the size, and the gap before each, in em of the hours. */
export const CLOCK_ASIDE = { font: 0.32, gap: 0.08 } as const;

/** The line of the time in em: some fonts (Georgia) set digits a little below a line as high as the font. */
export const CLOCK_LINE = 1.08;

/** What every text of the time is drawn in: the theme's regular weight, digits on one line (ADR-0129). */
export const CLOCK_TEXT = {
    fontWeight: 'fontWeightRegular',
    fontVariantNumeric: 'lining-nums tabular-nums',
} as const;

const DIGITS = [...'0123456789'];

/** A morning and an evening. */
const HALVES = [Date.UTC(2026, 0, 1, 9), Date.UTC(2026, 0, 1, 21)];

/** The widths the time consists of: a Ziffernplatz, how far digits reach out of theirs, the colon, AM or PM. */
export type ClockText = 'digit' | 'digitLeft' | 'digitRight' | 'colon' | 'period';

/**
 * The texts the width of the time consists of.
 *
 * @param settings - The settings.
 * @param settings.lang - The language.
 * @returns The texts.
 */
export const clockTexts = ({ lang }: DayViewSettings): MeasuredTexts<ClockText> => ({
    digit: { texts: DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, fixed: 0.7 },
    digitLeft: { texts: DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, reach: 'left', fixed: 0 },
    digitRight: { texts: DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, reach: 'right', fixed: 0 },
    colon: { texts: [':'], font: CLOCK_FONT, sx: CLOCK_TEXT, fixed: 0.26 },
    period: {
        texts: HALVES.map(at => timeOfDayParts(at, { lang, zone: 'UTC', hours: 'h12' }).period ?? ''),
        font: CLOCK_FONT * CLOCK_ASIDE.font,
        sx: CLOCK_TEXT,
        fixed: 1.7,
    },
});

/** What the time shows beside hours and minutes; `seconds` only while they are switched on. */
export function clockParts(
    at: number,
    zone: string,
    { data, lang }: DayViewSettings,
): Omit<TimeOfDayParts, 'seconds'> & { readonly seconds?: string } {
    const { seconds, ...parts } = timeOfDayParts(at, { lang, zone, hours: data.stundenformat });
    return data.sekundenZeigen === true ? { ...parts, seconds } : parts;
}

/** The size of hours and minutes at a Maßstab, in px. */
export const clockFont = (scale: number): number => CLOCK_FONT * scale;

/** The room the time of day needs: one line, hours and minutes with what stands beside them. */
export const clockNeed: PartNeed = (scale, input) => {
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const places = (count: number): number => digitLeft + count * digit + digitRight;
    const shown = clockParts(HALVES[0], 'UTC', input);
    const asides = [...(shown.seconds ? [places(2)] : []), ...(shown.period ? [period] : [])];
    const width = asides.reduce((sum, aside) => sum + CLOCK_ASIDE.gap + CLOCK_ASIDE.font * aside, places(4) + colon);
    return { width: width * clockFont(scale), height: CLOCK_LINE * clockFont(scale) };
};
