/**
 * The plan of the Weltzeit: how its lines of Orte lie in a box, by the plan rule of the lists
 * (`lib/datetime/listPlan`).
 *
 * @module DateTimeWorldClockCollectionWidget/worldClockPlan
 * @remarks
 * A line is the name and the time of an Ort: lying in the Liste (the name left, the time right), standing in the
 * Raster (the name above the time); the Tagesleiste, where it is on, below them over the whole width. All times have one size and fill the room; the name gives way with an ellipsis
 * down to {@link NAME_LEAST} px. Counted with the Orte set up and the widest time of the settings, never with the
 * time it is: the size never follows the clock. Pure; all sizes in px.
 */
import {
    listLeastBox,
    listPlan,
    listStage,
    type ListForm,
    type ListPlan,
    type PlannedList,
} from '../lib/datetime/listPlan';
import { fixedTextWidths, type MeasuredTexts } from '../lib/datetime/textWidths';
import { hasPeriod, timeTexts, type TimeAndDateSettings, type TimeText } from '../lib/datetime/timeAndDate';
import { PLACE_LIST, readWorldClockData, type WorldClockData } from '../lib/datetime/worldClockFields';
import { numberedListCountOf } from '../lib/widgetFamily/numberedList';
import { leastScale } from '../lib/widgetFamily/scaleRule';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import type { DrawnStage, MeasuredBox, SizeRule } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

/** The size of a name at Maßstab 1, in px. */
export const NAME_FONT = 15;

/** The size the time is measured in, in px: its widths are in em. */
const TIME_DESIGN = 48;

/** AM and PM beside the time: their size and the gap before them, in em of the time. */
export const TIME_ASIDE = { font: 0.36, gap: 0.08 } as const;

/** The line of the time in em: some fonts (Georgia) set digits a little below a line as high as the font. */
export const TIME_LINE = 1.08;

/** The line of a name in em. */
export const NAME_LINE = 1.3;

/** The least width of a name at Maßstab 1, in px: below it the name ends in an ellipsis. */
export const NAME_LEAST = 64;

/** The gap between name and time in a lying line at Maßstab 1, in px. */
export const NAME_GAP = 12;

/**
 * The Tagesleiste at Maßstab 1, in px: its band, how far the Jetzt-Marke reaches beyond it above and below, the
 * mark's light core and dark edge, and the gap above the strip. Band and mark grow with the Maßstab, never below
 * these ({@link stripScaleOf}).
 */
export const DAY_STRIP = { band: 6, reach: 3, core: 2, edge: 2, gap: 4 } as const;

/**
 * The Maßstab of the Tagesleiste.
 *
 * @param scale - The Maßstab of the line.
 * @returns It, at least 1.
 */
export const stripScaleOf = (scale: number): number => Math.max(1, scale);

/**
 * The height of the Tagesleiste, the reach of the Jetzt-Marke included.
 *
 * @param scale - The Maßstab of the line.
 * @returns The height in px.
 */
export const stripHeightOf = (scale: number): number => (DAY_STRIP.band + 2 * DAY_STRIP.reach) * stripScaleOf(scale);

/** The widths the Weltzeit consists of. */
export type WorldClockText = TimeText;

/** What a Weltzeit writes and shows by. */
export interface WorldClockSettings extends TimeAndDateSettings {
    readonly data: WorldClockData;
}

/** What the plan reads: the settings and the widths of the texts in em. */
export interface WorldClockInput extends WorldClockSettings {
    readonly textWidths: TextWidths<WorldClockText>;
}

/** What a line shows: its name, its time and its Tagesleiste, nothing it could leave out yet. */
export type LineParts = Readonly<Record<string, never>>;

/**
 * The texts of the Weltzeit.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const worldClockTexts = (settings: TimeAndDateSettings): MeasuredTexts<WorldClockText> =>
    timeTexts(settings, { digits: TIME_DESIGN, period: TIME_DESIGN * TIME_ASIDE.font });

/**
 * The width of the widest time, hours and minutes in four Ziffernplätze, AM or PM beside them.
 *
 * @param input - The settings and the widths.
 * @param font - The size of the time in px.
 * @returns The width in px.
 */
export function timeWidthOf(input: WorldClockInput, font: number): number {
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const digits = 4 * digit + colon + digitLeft + digitRight;
    return font * (digits + (hasPeriod(input) ? TIME_ASIDE.gap + TIME_ASIDE.font * period : 0));
}

/** The least Maßstab of a line: the name keeps 11 px. */
const LEAST = leastScale({ controls: [], texts: [NAME_FONT] });

/**
 * The list the plan rule lays out.
 *
 * @param input - The settings and the widths.
 * @returns The list: one rung, the Orte set up, the need of a line.
 */
function plannedListOf(input: WorldClockInput): PlannedList<LineParts> {
    return {
        ladder: [{ parts: {}, least: LEAST, leavesOut: false }],
        count: numberedListCountOf(PLACE_LIST, input.data),
        nameFont: NAME_FONT,
        coreOnly: input.data.ansicht === 'einfach',
        rowNeed: (form: ListForm, _parts, scale, valueFont) => {
            const name = { width: NAME_LEAST * scale, height: NAME_FONT * scale * NAME_LINE };
            const time = { width: timeWidthOf(input, valueFont), height: valueFont * TIME_LINE };
            const strip = input.data.tagesleisteZeigen ? DAY_STRIP.gap * scale + stripHeightOf(scale) : 0;
            return form === 'liste'
                ? {
                      width: name.width + NAME_GAP * scale + time.width,
                      height: Math.max(name.height, time.height) + strip,
                  }
                : { width: Math.max(name.width, time.width), height: name.height + time.height + strip };
        },
    };
}

/**
 * The stage of a box.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The stage.
 */
export const worldClockStage: SizeRule<WorldClockInput> = (box, input) => listStage(box, plannedListOf(input));

/**
 * How the lines lie in a box.
 *
 * @param stage - The stage they are drawn in.
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The plan.
 */
export const worldClockPlan = (stage: DrawnStage, box: MeasuredBox, input: WorldClockInput): ListPlan<LineParts> =>
    listPlan(stage, box, plannedListOf(input));

/** The settings of the Start-Anordnung: four Orte, the time with AM and PM. */
const START_SETTINGS: WorldClockSettings = { data: readWorldClockData({ ortAnzahl: 4 }), lang: 'en' };

/** With fixed widths: nothing can be measured while the widget types load. */
const START: WorldClockInput = { ...START_SETTINGS, textWidths: fixedTextWidths(worldClockTexts(START_SETTINGS)) };

/** The Start-Anordnung — four Orte in a Liste of one column, Voll — with the start size. */
export const WORLD_CLOCK_START = startArrangementOf({
    least: listLeastBox(plannedListOf(START)),
    stage: box => worldClockStage(box, START),
    shows: box => {
        const plan = worldClockPlan('voll', box, START);
        return worldClockStage(box, START) === 'voll' && plan.form === 'liste' && plan.columns === 1;
    },
});
