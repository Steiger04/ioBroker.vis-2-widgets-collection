/**
 * The plan of the 24-hour ring: how large the ring, its band, its hours and its centre are in a box, and what it
 * leaves out.
 *
 * @module DateTimeDayRingCollectionWidget/dayRingPlan
 * @remarks
 * The ring is the main display and fills the box without an upper bound; the time fills the width of the inner
 * circle and stands at least 2.5 times as large as the date (ADR-0122). What has no room goes in the order of the
 * spec: the hours (also in Voll, below 11 px), then sunrise and sunset, then the date, its short form first. The ring, its Jetzt-Marke and
 * the time never go. Counted with the widest texts of the settings, never with the time or the day it is: the size
 * never follows the clock. Pure; all sizes in px.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import { hasPeriod, type TimeAndDateSettings } from '../lib/datetime/timeAndDate';
import { readDayRingData, type DayRingData } from '../lib/datetime/dayRingFields';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';
import { RING_FONTS, SUN_LINE, TEXT_LINE, TIME_ASIDE, TIME_LINE, dayRingTexts, type DayRingText } from './dayRingTexts';

/** The diameter the measures at Maßstab 1 belong to, in px. */
const RING_DESIGN = 240;

/** The least size of every text but the time, in px. */
const LEAST_TEXT = 11;

/** The time is at least this many times as large as the date. */
const TIME_OVER_DATE = 2.5;

/**
 * The measures of the ring at Maßstab 1, in px: its band (at least 6 px, a twentieth of the diameter), how far the
 * Jetzt-Marke reaches beyond it, its core and its edge, the gap between band, hours and centre, the gap between time
 * and date in em of the date, the hours' size.
 */
export const RING = { band: 6, bandShare: 1 / 20, reach: 3, core: 2, edge: 1.5, gap: 6, dateGap: 0.2 } as const;

/** What a Tagesring writes and shows by. */
export interface DayRingSettings extends TimeAndDateSettings {
    readonly data: DayRingData;
    /**
     * Whether a Standort holds, at the widget or in ioBroker: only then the sun line counts. It holds while one set
     * at the widget is awaited or cannot be used, so the size never follows the place.
     */
    readonly hasPlace: boolean;
}

/** What the plan reads: the settings and the widths of the texts in em. */
export interface DayRingInput extends DayRingSettings {
    readonly textWidths: TextWidths<DayRingText>;
}

/** How the date is shown: in full, in its short form, or not. */
export type DateForm = 'long' | 'short' | false;

/** What the ring shows. */
export interface RingShown {
    readonly hours: boolean;
    readonly date: DateForm;
    /** Sunrise and sunset below the date. */
    readonly sun: boolean;
    readonly seconds: boolean;
}

/** The ring in a box. */
export interface DayRingPlan {
    /** The diameter of the ring with the Jetzt-Marke's reach. */
    readonly diameter: number;
    /** The Maßstab: the diameter against that of the design. */
    readonly scale: number;
    /** The width of its band. */
    readonly band: number;
    /** The Jetzt-Marke: how far it reaches beyond the band, its core and its edge. */
    readonly mark: { readonly reach: number; readonly core: number; readonly edge: number };
    /** The gap between band, hours and centre. */
    readonly gap: number;
    /** The sizes of the texts; the sun line is as large as the date. */
    readonly fonts: { readonly time: number; readonly date: number; readonly sun: number; readonly hours: number };
    readonly shown: RingShown;
}

/** What one try of the plan shows. */
interface Try {
    readonly hours: boolean;
    readonly date: DateForm;
    readonly sun: boolean;
}

/**
 * The width of the time in em of its size: hours and minutes in Ziffernplätze, beside them smaller the seconds and
 * AM or PM.
 *
 * @param input - The settings and the widths.
 * @returns The width in em.
 */
function timeWidthOf(input: DayRingInput): number {
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const places = (count: number): number => digitLeft + count * digit + digitRight;
    const asides = [...(input.data.sekundenZeigen ? [places(2)] : []), ...(hasPeriod(input) ? [period] : [])];
    return places(4) + colon + asides.reduce((sum, aside) => sum + TIME_ASIDE.gap + TIME_ASIDE.font * aside, 0);
}

/**
 * The width of the sun line in em of its size: two times with their arrows, or the name of a polar day.
 *
 * @param input - The settings and the widths.
 * @returns The width in em.
 */
function sunWidthOf(input: DayRingInput): number {
    const { sunTime, polarDay } = input.textWidths;
    return Math.max(2 * (SUN_LINE.arrow + sunTime) + SUN_LINE.gap, polarDay);
}

/** The measures of a ring of a diameter, without its texts. */
function measuresOf(diameter: number): Pick<DayRingPlan, 'diameter' | 'band' | 'mark' | 'gap' | 'scale'> {
    const scale = diameter / RING_DESIGN;
    return {
        diameter,
        scale,
        band: Math.max(RING.band, diameter * RING.bandShare),
        mark: {
            reach: Math.max(1, RING.reach * scale),
            core: Math.max(2, RING.core * scale),
            edge: Math.max(1, RING.edge * scale),
        },
        gap: Math.max(2, RING.gap * scale),
    };
}

/**
 * The largest time, date and sun line of a try in a ring, or none where the try has no room: the time as large as
 * the room in the centre allows, date and sun line in one size, as large as their lines allow but never larger than
 * the time asks (2.5:1) and never below 11 px.
 *
 * @param diameter - The ring's diameter.
 * @param input - The settings and the widths.
 * @param attempt - What it shows.
 * @returns The sizes, or `undefined`.
 */
function fontsOf(diameter: number, input: DayRingInput, attempt: Try): DayRingPlan['fonts'] | undefined {
    const { band, mark, gap, scale } = measuresOf(diameter);
    const { textWidths } = input;
    const hours = RING_FONTS.hours * scale;
    if (attempt.hours && hours < LEAST_TEXT) {
        return undefined;
    }
    // The room inside the band, and inside the hours where they stand: on the left and right as wide as the
    // widest, at the top and bottom as high as their line.
    const radius = diameter / 2 - mark.reach - band - gap;
    const across = attempt.hours ? radius - hours * textWidths.hours - gap : radius;
    const upright = attempt.hours ? radius - hours * TEXT_LINE - gap : radius;
    if (across <= 0 || upright <= 0) {
        return undefined;
    }
    const timeEm = timeWidthOf(input);
    // The lines below the time, their widths in em.
    const lines = [
        ...(attempt.date ? [textWidths[attempt.date === 'long' ? 'date' : 'dateShort']] : []),
        ...(attempt.sun ? [sunWidthOf(input)] : []),
    ];
    const linesEm = Math.max(0, ...lines);
    /** The lines below the time at a time's size; `undefined` without room. */
    const fitting = (time: number): { date: number; height: number } | undefined => {
        const timeHeight = time * TIME_LINE;
        if (lines.length === 0) {
            const half = timeHeight / 2;
            const halfWidth = (time * timeEm) / 2;
            return half <= upright && halfWidth <= across && half ** 2 + halfWidth ** 2 <= radius ** 2
                ? { date: 0, height: timeHeight }
                : undefined;
        }
        const largest = time / TIME_OVER_DATE;
        const height = timeHeight + lines.length * largest * (RING.dateGap + TEXT_LINE);
        const half = height / 2;
        if (half > upright || half >= radius) {
            return undefined;
        }
        // Each line keeps inside the circle at the edge of the block farthest from the middle.
        const chord = Math.min(across, Math.sqrt(radius ** 2 - half ** 2));
        if ((time * timeEm) / 2 > chord) {
            return undefined;
        }
        const date = Math.min(largest, (2 * chord) / linesEm);
        return date >= LEAST_TEXT ? { date, height } : undefined;
    };
    // The time grows until it has no room: the largest that fits, to a tenth of a px.
    let low = lines.length > 0 ? LEAST_TEXT * TIME_OVER_DATE : 0;
    if (!fitting(low) && low > 0) {
        return undefined;
    }
    let high = 2 * radius;
    while (high - low > 0.1) {
        const middle = (low + high) / 2;
        if (fitting(middle)) {
            low = middle;
        } else {
            high = middle;
        }
    }
    const fits = fitting(low);
    return fits && low > 0 ? { time: low, date: fits.date, sun: fits.date, hours } : undefined;
}

/**
 * What the ring tries to show, the fullest first, in the order the spec leaves parts out.
 *
 * @param input - The settings.
 * @returns The tries.
 */
function triesOf(input: DayRingInput): Try[] {
    const dates: DateForm[] = input.data.datumZeigen ? ['long', 'short', false] : [false];
    const sun = input.hasPlace && input.data.sonnenzeitenZeigen;
    return [
        { hours: true, date: dates[0], sun },
        ...(sun ? [{ hours: false, date: dates[0], sun }] : []),
        ...dates.map(date => ({ hours: false, date, sun: false })),
    ];
}

/**
 * The ring in a box.
 *
 * @param box - The box the ring stands in.
 * @param input - The settings and the widths.
 * @returns The plan.
 */
export function dayRingPlan(box: MeasuredBox, input: DayRingInput): DayRingPlan {
    const diameter = Math.max(0, Math.min(box.width, box.height));
    const measures = measuresOf(diameter);
    for (const attempt of triesOf(input)) {
        const fonts = fontsOf(diameter, input, attempt);
        if (fonts) {
            return { ...measures, fonts, shown: { ...attempt, seconds: input.data.sekundenZeigen } };
        }
    }
    // The time never goes: as large as the room inside the band allows.
    const radius = Math.max(0, diameter / 2 - measures.mark.reach - measures.band - measures.gap);
    return {
        ...measures,
        fonts: { time: (2 * radius * 0.9) / timeWidthOf(input), date: 0, sun: 0, hours: 0 },
        shown: { hours: false, date: false, sun: false, seconds: input.data.sekundenZeigen },
    };
}

/**
 * The stage of the ring in a box: Voll while the date stands as it is set, else the tile.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The stage.
 */
export const dayRingStage: SizeRule<DayRingInput> = (box, input): SizeStage =>
    !input.data.datumZeigen || dayRingPlan(box, input).shown.date !== false ? 'voll' : 'mini';

/** The settings of the Start-Anordnung: the defaults, the time with AM and PM. */
const START_SETTINGS: DayRingSettings = { data: readDayRingData({}), lang: 'en', hasPlace: true };

/** With fixed widths: nothing can be measured while the widget types load. */
const START: DayRingInput = { ...START_SETTINGS, textWidths: fixedTextWidths(dayRingTexts(START_SETTINGS)) };

/**
 * Whether a box shows the Start-Anordnung: Voll with the hours and the date in full.
 *
 * @param box - The box.
 * @returns Whether it does.
 */
function showsStart(box: MeasuredBox): boolean {
    const { shown } = dayRingPlan(box, START);
    return dayRingStage(box, START) === 'voll' && shown.hours && shown.date === 'long';
}

/**
 * The least square box that shows the Start-Anordnung, to a hundredth of a px.
 *
 * @returns The box.
 */
function leastStartBox(): MeasuredBox {
    let low = 0;
    let high = 4096;
    while (high - low > 0.01) {
        const middle = (low + high) / 2;
        if (showsStart({ width: middle, height: middle })) {
            high = middle;
        } else {
            low = middle;
        }
    }
    return { width: high, height: high };
}

/** The Start-Anordnung — the ring with its hours and the full date in Voll — with the start size. */
export const DAY_RING_START = startArrangementOf({
    least: leastStartBox(),
    stage: box => dayRingStage(box, START),
    shows: showsStart,
});
