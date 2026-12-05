/**
 * The room the sun needs in the Tagesblick: its drawing and the times it rises and sets.
 *
 * @module DateTimeDayViewCollectionWidget/sunNeed
 * @remarks
 * Counted with the widest times and with the names of the polar days, so the size never follows the day.
 * The length of the day counts for nothing: it stands where there is room to spare.
 */
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { longestTimes } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';

import { CURVE } from './curveNeed';
import type { DayViewSettings, PartNeed, PartProps, SunForm } from './dayViewPart';
import { SKY_BAND } from './skyBandNeed';

/** The size of the line at Maßstab 1, in px. */
export const SUN_FONT = 12;

/**
 * The times: the height of their line and of each where they stand one below the other, the arrow before a time
 * with the gap after it, and the gap between them, in em.
 */
export const SUN_LINE = { height: 1.5, stacked: 1.25, arrow: 1.1, gap: 1 } as const;

/** What every text of the line is drawn in. */
export const SUN_TEXT = { fontVariantNumeric: 'tabular-nums' } as const;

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
        texts: longestTimes({ lang, hours: data.stundenformat }),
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
        fixed: 10.8,
    },
});

/** The gap between the drawing and its times, and the least width of a drawing, large and small, at Maßstab 1 in px. */
export const SUN_DRAWING = { gap: 6, leastWidth: 128, leastSmall: 72 } as const;

/** What the drawings are as high as, at Maßstab 1 in px; on the „Himmel im Hintergrund“ the sun has some free sky. */
const DRAWINGS = {
    tageskurve: { drawing: CURVE.height, small: CURVE.small },
    himmelsband: { drawing: SKY_BAND.height, small: SKY_BAND.small },
    himmel: { drawing: 64, small: 0 },
    keine: { drawing: 0, small: 0 },
} as const;

/**
 * The Sonnendarstellung; without a place there is none.
 *
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @param settings.hasPlace - Whether a Standort is set.
 * @returns The Sonnendarstellung.
 */
export const sunViewOf = ({ data, hasPlace }: DayViewSettings): keyof typeof DRAWINGS =>
    hasPlace ? (data.sonnendarstellung ?? 'tageskurve') : 'keine';

/**
 * The forms the sun takes, the fullest first: in Voll everything stands but the free sky, in Einfach the
 * drawing goes before the times.
 *
 * @param settings - The settings.
 * @returns The forms of Voll and of Einfach; none without a sun.
 */
export function sunForms(settings: DayViewSettings): { voll: SunForm[]; einfach: SunForm[] } {
    const view = sunViewOf(settings);
    if (view === 'keine') {
        return { voll: [], einfach: [] };
    }
    return view === 'himmel'
        ? { voll: ['drawing', 'line'], einfach: ['times'] }
        : { voll: ['drawing'], einfach: ['small', 'times'] };
}

/** The height of the drawing in px; 0 without one. */
export const drawingHeight = ({ scale, shown: { sun }, input }: PartProps): number =>
    sun === 'drawing' || sun === 'small' ? DRAWINGS[sunViewOf(input)][sun] * scale : 0;

/** The size of the times at a Maßstab, in px. */
export const sunFont = (scale: number): number => SUN_FONT * scale;

/** Whether the times stand one below the other. */
export const isTimesStacked = ({ shown: { sun }, stacked }: PartProps): boolean =>
    sun === 'small' || (stacked && sun !== 'drawing');

/** The width of the times one below the other, in px: the same on every day. */
export const stackedTimes = ({ scale, input }: PartProps): number =>
    Math.max(SUN_LINE.arrow + input.textWidths.sunTime, input.textWidths.polarDay) * sunFont(scale);

/** The room of the sun: the drawing over the line of its times, beside them, or the times alone. */
export const sunNeed: PartNeed = part => {
    const { scale, shown, input } = part;
    if (!shown.sun) {
        return undefined;
    }
    const drawing = drawingHeight(part);
    const gap = SUN_DRAWING.gap * scale;
    const grows = drawing > 0 && sunViewOf(input) !== 'himmel';
    if (shown.sun === 'small') {
        return { width: SUN_DRAWING.leastSmall * scale + gap + stackedTimes(part), height: drawing, grows };
    }
    const { sunTime, polarDay } = input.textWidths;
    const free = drawing && drawing + gap;
    return {
        width: Math.max(
            grows ? SUN_DRAWING.leastWidth * scale : 0,
            isTimesStacked(part)
                ? stackedTimes(part)
                : Math.max(2 * (SUN_LINE.arrow + sunTime) + SUN_LINE.gap, polarDay) * sunFont(scale),
        ),
        height: free + (isTimesStacked(part) ? 2 * SUN_LINE.stacked : SUN_LINE.height) * sunFont(scale),
        free: grows ? 0 : free,
        grows,
    };
};
