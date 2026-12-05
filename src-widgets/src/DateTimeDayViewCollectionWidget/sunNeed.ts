/**
 * The room sunrise and sunset need in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/sunNeed
 * @remarks
 * Counted with the widest times and with the names of the polar days, so the size never follows the day.
 * The length of the day counts for nothing: it stands where there is room to spare.
 */
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';

import type { DayViewSettings, PartNeed } from './dayViewPart';

/** The size of the line at Maßstab 1, in px. */
export const SUN_FONT = 12;

/** The line: its height, the arrow before a time with the gap after it, and the gap between the times, in em. */
export const SUN_LINE = { height: 1.5, arrow: 1.1, gap: 1 } as const;

/** What every text of the line is drawn in. */
export const SUN_TEXT = { fontVariantNumeric: 'tabular-nums' } as const;

/** A morning and an evening with two digits each. */
const WIDEST_TIMES = [Date.UTC(2026, 0, 1, 10), Date.UTC(2026, 0, 1, 22)];

/** The texts of the line: a time, the name of a polar day. */
export type SunText = 'sunTime' | 'polarDay';

/**
 * The texts the width of the line consists of.
 *
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @param settings.lang - The language.
 * @returns The texts.
 */
export const sunTexts = ({ data, lang }: DayViewSettings): MeasuredTexts<SunText> => ({
    sunTime: {
        texts: WIDEST_TIMES.map(at => formatTimeOfDay(at, { lang, hours: data.stundenformat, zone: 'UTC' })),
        font: SUN_FONT,
        sx: SUN_TEXT,
        fixed: 5,
    },
    polarDay: {
        // Asked for when it is measured: the start size is worked out before there are translations.
        get texts() {
            return [translate('datetime_polartag'), translate('datetime_polarnacht')];
        },
        font: SUN_FONT,
        sx: SUN_TEXT,
        fixed: 9,
    },
});

/** The size of the line at a Maßstab, in px. */
export const sunFont = (scale: number): number => SUN_FONT * scale;

/** The room the line needs: both times, or the name of a polar day. */
export const sunNeed: PartNeed = (scale, { data, hasPlace, textWidths: { sunTime, polarDay } }) => {
    if (!hasPlace || data.sonnendarstellung === 'keine') {
        return undefined;
    }
    const times = 2 * (SUN_LINE.arrow + sunTime) + SUN_LINE.gap;
    return { width: Math.max(times, polarDay) * sunFont(scale), height: SUN_LINE.height * sunFont(scale) };
};
