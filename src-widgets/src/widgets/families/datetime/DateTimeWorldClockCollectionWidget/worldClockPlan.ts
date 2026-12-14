/**
 * The plan of the Weltzeit: how its lines of Orte lie in a box, by the plan rule of the lists
 * (`widgets/families/datetime/shared/listPlan`).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockPlan
 * @remarks
 * A line is the name and the time of an Ort, with the Unterzeile where it is on: lying in the Liste (the name over the
 * Unterzeile left, the time right), standing in the Raster (name, time, Unterzeile); the Tagesleiste, where it is on,
 * below them over the whole width. The Unterzeile is the first to go. All times have one size and fill the room; the
 * name gives way with an ellipsis down to {@link NAME_LEAST} px. Counted with the Orte set up and the widest time of the
 * settings, never with the time it is: the size never follows the clock. Pure; all sizes in px.
 */
import { listLeftOut } from '@/widgets/families/datetime/shared/listLeftOut';
import {
    listDialogHeight,
    listLeastBox,
    listPlan,
    listStage,
    type ListForm,
    type ListPlan,
    type PlannedList,
} from '@/widgets/families/datetime/shared/listPlan';
import { fixedTextWidths, type MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import {
    hasPeriod,
    timeTexts,
    type TimeAndDateSettings,
    type TimeText,
} from '@/widgets/families/datetime/shared/timeAndDate';
import { PLACE_LIST, readWorldClockData, type WorldClockData } from './worldClockFields';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { leastScale } from '@/widgets/families/shared/scaleRule';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';
import { widestSublines } from './placeSubline';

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
 * mark's dark edge, and the gap above the strip. Band and mark grow with the Maßstab, never below
 * these ({@link stripScaleOf}).
 */
export const DAY_STRIP = { band: 6, reach: 3, edge: 1.5, gap: 4 } as const;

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

/** The size of the Unterzeile at Maßstab 1, in px; its line is a name's. */
export const SUBLINE_FONT = 12;

/** The widths the Weltzeit consists of: those of the time, and the widest Unterzeile. */
export type WorldClockText = TimeText | 'subline';

/** What a Weltzeit writes and shows by. */
export interface WorldClockSettings extends TimeAndDateSettings {
    readonly data: WorldClockData;
}

/** What the plan reads: the settings and the widths of the texts in em. */
export interface WorldClockInput extends WorldClockSettings {
    readonly textWidths: TextWidths<WorldClockText>;
}

/** What a line shows besides its name and its time, which it never leaves out. */
export interface LineParts {
    /** The Unterzeile: time difference and word of the day. */
    readonly subline: boolean;
    /** The Tagesleiste: the day and night of the Ort. */
    readonly strip: boolean;
}

/**
 * The width of the Unterzeile while nothing is measured, and for the start size: the widest of all eleven languages as
 * Chrome draws it in Inter, the widest of the fonts measured (Portuguese 15.59 em), rounded up to a quarter em.
 */
const FIXED_SUBLINE = 15.75;

/**
 * The texts of the Weltzeit.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const worldClockTexts = (settings: TimeAndDateSettings): MeasuredTexts<WorldClockText> => ({
    ...timeTexts(settings, { digits: TIME_DESIGN, period: TIME_DESIGN * TIME_ASIDE.font }),
    subline: { texts: () => widestSublines(settings.lang), font: SUBLINE_FONT, fixed: FIXED_SUBLINE },
});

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

/** The least Maßstab of a line with its Unterzeile: that keeps 11 px, too. */
const LEAST_WITH_SUBLINE = leastScale({ controls: [], texts: [NAME_FONT, SUBLINE_FONT] });

/**
 * The rungs of a line, the fullest first: what is switched on of Tagesleiste and Unterzeile, then without the
 * Tagesleiste (the end of Voll), then the Kernzeile of name and time.
 *
 * @param data - The settings.
 * @param data.tagesleisteZeigen - Whether the Tagesleiste is on.
 * @param data.unterzeileZeigen - Whether the Unterzeile is on.
 * @returns The rungs; each but the first leaves out something counted.
 */
function ladderOf({ tagesleisteZeigen, unterzeileZeigen }: WorldClockData): PlannedList<LineParts>['ladder'] {
    const strip = Boolean(tagesleisteZeigen);
    const subline = Boolean(unterzeileZeigen);
    const rungOf = (parts: LineParts, leavesOut: boolean): PlannedList<LineParts>['ladder'][number] => ({
        parts,
        least: parts.subline ? LEAST_WITH_SUBLINE : LEAST,
        leavesOut,
    });
    const rungs = [
        { strip, subline },
        ...(strip && subline ? [{ strip: false, subline }] : []),
        ...(strip || subline ? [{ strip: false, subline: false }] : []),
    ];
    return [rungOf(rungs[0], false), ...rungs.slice(1).map(parts => rungOf(parts, true))];
}

/**
 * The list the plan rule lays out.
 *
 * @param input - The settings and the widths.
 * @returns The list: the rungs ({@link ladderOf}), the Orte set up, the need of a line.
 */
export function plannedListOf(input: WorldClockInput): PlannedList<LineParts> {
    return {
        ladder: ladderOf(input.data),
        count: numberedListCountOf(PLACE_LIST, input.data),
        nameFont: NAME_FONT,
        coreOnly: input.data.ansicht === 'einfach',
        rowNeed: (form: ListForm, parts, scale, valueFont, nameAside = 0) => {
            // The Unterzeile is never cut short: the name's column holds its widest text. Without a name (a small
            // tile) neither its line nor its least width; with something beside it, that too.
            const subline = parts.subline ? SUBLINE_FONT * scale : 0;
            const named = nameAside !== null;
            const name = {
                width: Math.max(named ? NAME_LEAST * scale + nameAside : 0, input.textWidths.subline * subline),
                height: (named ? NAME_FONT * scale * NAME_LINE : 0) + subline * NAME_LINE,
            };
            const time = { width: timeWidthOf(input, valueFont), height: valueFont * TIME_LINE };
            const strip = parts.strip ? DAY_STRIP.gap * scale + stripHeightOf(scale) : 0;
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
 * What the Weltzeit leaves out, for the reasons and the Mini-Dialog of the family (`widgets/families/datetime/shared/leftOutReasons`): the
 * Unterzeile and the Tagesleiste count.
 */
export const WORLD_CLOCK_LEFT_OUT = listLeftOut<LineParts>(['subline', 'strip']);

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
 * @param stage - The stage they are drawn in; `mini`: the tile; `dialog`: everything, in the Mini-Dialog.
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The plan; whether it shows less than is set up (`less`) tells whether a tap opens the rest.
 */
export const worldClockPlan = (
    stage: SizeStage | 'dialog',
    box: MeasuredBox,
    input: WorldClockInput,
): ListPlan<LineParts> => listPlan(stage, box, plannedListOf(input));

/**
 * The height everything needs in the Mini-Dialog.
 *
 * @param area - The area of the dialog.
 * @param input - The settings and the widths.
 * @returns The height in px.
 */
export const worldClockDialogHeight = (area: MeasuredBox, input: WorldClockInput): number =>
    listDialogHeight(area, plannedListOf(input));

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
