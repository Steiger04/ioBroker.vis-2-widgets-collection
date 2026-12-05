/**
 * The room the time of day needs in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/clockNeed
 * @remarks
 * Counted with two digits in each place, not with the time it is: the size never follows the clock.
 */
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { has12Hours, timeOfDayParts, type TimeOfDayFormat, type TimeOfDayParts } from '../lib/datetime/timeOfDay';

import type { Content, DayViewSettings, PartNeed } from './dayViewPart';

/** The size of hours and minutes they are measured in, in px. */
const CLOCK_FONT = 64;

/** Seconds, AM and PM beside the hours: the size, also in the tile, and the gap before each, in em of the hours. */
const CLOCK_ASIDE = { font: 0.32, tile: 0.5, gap: 0.08 } as const;

/** The gap before seconds, AM and PM in em of the hours. */
export const CLOCK_GAP = CLOCK_ASIDE.gap;

/** The size of seconds, AM and PM in em of the hours. */
export const asideFont = ({ tile }: Content): number => (tile ? CLOCK_ASIDE.tile : CLOCK_ASIDE.font);

/** The line of the time in em: some fonts (Georgia) set digits a little below a line as high as the font. */
export const CLOCK_LINE = 1.08;

/**
 * Hours above minutes, in em: the line of each, close as most digits have nothing below them, and the room below both,
 * as some do (Georgia).
 */
export const CLOCK_STACKED = { line: 0.86, below: 0.1 } as const;

/** What every text of the time is drawn in: the theme's regular weight, digits on one line (ADR-0129). */
export const CLOCK_TEXT = {
    fontWeight: 'fontWeightRegular',
    fontVariantNumeric: 'lining-nums tabular-nums',
} as const;

/** How every time in the widget is written. */
export const timeFormatOf = ({ data, lang }: DayViewSettings): Omit<TimeOfDayFormat, 'zone'> => ({
    lang,
    hours: data.stundenformat,
});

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
    digit: { texts: () => DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, fixed: 0.7 },
    digitLeft: { texts: () => DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, reach: 'left', fixed: 0 },
    digitRight: { texts: () => DIGITS, font: CLOCK_FONT, sx: CLOCK_TEXT, reach: 'right', fixed: 0 },
    colon: { texts: () => [':'], font: CLOCK_FONT, sx: CLOCK_TEXT, fixed: 0.26 },
    period: {
        texts: () => HALVES.map(at => timeOfDayParts(at, { lang, zone: 'UTC', hours: 'h12' }).period ?? ''),
        font: CLOCK_FONT * CLOCK_ASIDE.font,
        sx: CLOCK_TEXT,
        fixed: 1.7,
    },
});

/** The time of day in its parts, as the settings have it. */
export const clockParts = (at: number, zone: string, settings: DayViewSettings): TimeOfDayParts =>
    timeOfDayParts(at, { ...timeFormatOf(settings), zone });

/** Whether AM or PM stands beside hours and minutes. */
const hasPeriod = (settings: DayViewSettings): boolean => has12Hours(timeFormatOf(settings));

/** Whether anything stands beside hours and minutes. */
export const hasAside = (shown: Content, settings: DayViewSettings): boolean => shown.seconds || hasPeriod(settings);

/**
 * The room the time of day needs: one line, hours and minutes with what stands beside them; stacked the hours stand
 * above the minutes and the rest below.
 */
export const clockNeed: PartNeed = ({ timeFont, stacked, shown, input }) => {
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const places = (count: number): number => digitLeft + count * digit + digitRight;
    const asides = [...(shown.seconds ? [places(2)] : []), ...(hasPeriod(input) ? [period] : [])];
    const asideWidth = asides.reduce((sum, aside) => sum + CLOCK_GAP + asideFont(shown) * aside, 0);
    return stacked
        ? {
              width: timeFont * Math.max(places(2), asideWidth - CLOCK_GAP),
              height:
                  timeFont *
                  (2 * CLOCK_STACKED.line + CLOCK_STACKED.below + (asides.length && asideFont(shown) * CLOCK_LINE)),
          }
        : { width: timeFont * (places(4) + colon + asideWidth), height: timeFont * CLOCK_LINE };
};
