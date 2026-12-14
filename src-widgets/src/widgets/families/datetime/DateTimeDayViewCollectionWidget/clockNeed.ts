/**
 * The room the time of day needs in the Tagesblick.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/clockNeed
 * @remarks
 * Counted with two digits in each place, not with the time it is: the size never follows the clock.
 */
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import {
    hasPeriod,
    timeTexts,
    type TimeAndDateSettings,
    type TimeText,
} from '@/widgets/families/datetime/shared/timeAndDate';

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

/**
 * The texts the width of the time consists of, in the sizes of hours and minutes and of what stands beside them.
 *
 * @param settings - The settings.
 * @returns The texts.
 */
export const clockTexts = (settings: TimeAndDateSettings): MeasuredTexts<TimeText> =>
    timeTexts(settings, { digits: CLOCK_FONT, period: CLOCK_FONT * CLOCK_ASIDE.font });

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
