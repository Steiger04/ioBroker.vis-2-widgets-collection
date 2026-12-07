/**
 * How the Zeitpunkte lay out their rows in a box: the plan rule of the lists (`lib/datetime/listPlan`) with the rows
 * of the Zeitpunkte, and the Start-Anordnung.
 *
 * @module DateTimePointsCollectionWidget/pointsPlan
 * @remarks
 * A row shows its name and its value, the value at least 1.5 times as large as the name (ADR-0122 Nachtrag „the
 * lists at little room“). Every entry set up counts, hidden and empty ones too, so the size never follows the day.
 * The widest value counts as the browser measures it in the language; a fixed width holds until then and for the
 * start size. Pure.
 */
import { listLeastBox, listPlan, listStage, type ListForm, type PlannedList } from '../lib/datetime/listPlan';
import { leastScale } from '../lib/widgetFamily/scaleRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';

/** The sizes at Maßstab 1 in px, and the lines in em; the Unterzeile never below `sublineLeast` (Startwerte). */
export const POINT_FONTS = {
    name: 16,
    nameLine: 1.3,
    valueLine: 1.15,
    subline: 13,
    sublineLine: 1.3,
    sublineLeast: 11,
} as const;

/** The least size of a Symbol in px: as high as name and Unterzeile, never smaller (Startwert). */
export const SYMBOL_LEAST = 16;

/**
 * The Warnkapsel in em of the value, each never below its least px (Startwerte, ADR-0124 Nachtrag 2026-12-05):
 * padding across and down, the triangle and its gap to the value.
 */
export const CAPSULE = {
    padX: 0.4,
    padXLeast: 4,
    padY: 0.15,
    padYLeast: 2,
    sign: 0.7,
    signLeast: 9,
    gap: 0.4,
} as const;

/** What the rows hold beside name and value, by the settings: every row holds the room of each, so none jumps. */
export interface RowParts {
    /** An entry has a place for a Fortschritt: every row holds it under the value. */
    readonly progress?: boolean;
    /** The Unterzeile is on. */
    readonly subline?: boolean;
    /** An entry has a Symbol. */
    readonly symbol?: boolean;
    /** An entry has a Warnschwelle: every value holds the room of the Warnkapsel. */
    readonly capsule?: boolean;
}

/**
 * The size of the Unterzeile at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @returns Its size in px.
 */
export const sublineFont = (scale: number): number => Math.max(POINT_FONTS.sublineLeast, POINT_FONTS.subline * scale);

/**
 * The size of a Symbol: as high as name and Unterzeile beside it, never below {@link SYMBOL_LEAST}.
 *
 * @param scale - The Maßstab.
 * @param subline - Whether the Unterzeile stands beside it (a lying row with the Unterzeile on).
 * @returns Its width and height in px.
 */
export const symbolSize = (scale: number, subline: boolean): number =>
    Math.max(
        SYMBOL_LEAST,
        POINT_FONTS.name * POINT_FONTS.nameLine * scale + (subline ? sublineFont(scale) * POINT_FONTS.sublineLine : 0),
    );

/** The measures of the Warnkapsel around a value of a size, in px. */
export interface CapsuleSizes {
    readonly padX: number;
    readonly padY: number;
    readonly sign: number;
    readonly gap: number;
}

/**
 * The measures of the Warnkapsel around a value: it grows with the value.
 *
 * @param font - The size of the value in px.
 * @returns Its measures.
 */
export const capsuleSizes = (font: number): CapsuleSizes => ({
    padX: Math.max(CAPSULE.padXLeast, CAPSULE.padX * font),
    padY: Math.max(CAPSULE.padYLeast, CAPSULE.padY * font),
    sign: Math.max(CAPSULE.signLeast, CAPSULE.sign * font),
    gap: CAPSULE.gap * font,
});

/**
 * What the Warnkapsel adds to a value of a size.
 *
 * @param font - The size of the value in px.
 * @returns Its width and height in px.
 */
export function capsuleRoom(font: number): MeasuredBox {
    const { padX, padY, sign, gap } = capsuleSizes(font);
    return { width: 2 * padX + sign + gap, height: 2 * padY };
}

/** The least width of a name in px: it ends with an ellipsis, never narrower. */
export const NAME_LEAST = 64;

/** The gap between name and value in a lying row, at Maßstab 1 in px. */
export const NAME_GAP = 12;

/**
 * The Fortschritt under the value at Maßstab 1 in px: its height, never below `least`, and its gap to the value
 * (Startwerte). Lying, it is as wide as the value's column; standing, as wide as the row.
 */
export const POINT_PROGRESS = { height: 4, least: 3, gap: 4 } as const;

/** The width of the widest value in em of its size while it is not measured („vor 23 Std. 59 Min.“). */
export const VALUE_WIDTH = 9;

/** What a row shows: its name and its value, nothing that may give way. */
export type PointParts = Readonly<Record<string, never>>;

/** The one rung of the rows: they leave out nothing. */
const RUNG = {
    parts: {},
    least: leastScale({ controls: [], texts: [POINT_FONTS.name] }),
    leavesOut: false,
} as const;

/**
 * What one row needs in a form, with its widest value.
 *
 * @param valueWidth - The width of the widest value in em of its size.
 * @param parts - What every row holds beside name and value.
 * @param parts.progress - A place for a Fortschritt under the value.
 * @param parts.subline - The Unterzeile.
 * @param parts.symbol - The room of a Symbol.
 * @param parts.capsule - The room of the Warnkapsel.
 * @returns What a row needs in a form at a Maßstab with the value at a size in px.
 */
const rowNeedOf =
    (valueWidth: number, { progress, subline, symbol, capsule }: RowParts) =>
    (form: ListForm, _parts: PointParts, scale: number, valueFont: number): MeasuredBox => {
        const lying = form === 'liste';
        const nameLine = POINT_FONTS.name * POINT_FONTS.nameLine * scale;
        const sub = subline ? sublineFont(scale) * POINT_FONTS.sublineLine : 0;
        const icon = symbol ? symbolSize(scale, lying && !!subline) : 0;
        const beside = symbol ? icon + NAME_GAP * scale : 0;
        const under = progress
            ? POINT_PROGRESS.gap * scale + Math.max(POINT_PROGRESS.least, POINT_PROGRESS.height * scale)
            : 0;
        const room = capsule ? capsuleRoom(valueFont) : { width: 0, height: 0 };
        const value = {
            width: valueWidth * valueFont + room.width,
            height: valueFont * POINT_FONTS.valueLine + room.height + under,
        };
        if (lying) {
            const text = { width: beside + NAME_LEAST * scale, height: Math.max(nameLine + sub, icon) };
            return { width: text.width + NAME_GAP * scale + value.width, height: Math.max(text.height, value.height) };
        }
        const head = { width: beside + NAME_LEAST * scale, height: Math.max(nameLine, icon) };
        return { width: Math.max(head.width, value.width), height: head.height + value.height + sub };
    };

/**
 * The list of a Zeitpunkte widget for the plan rule.
 *
 * @param count - The entries set up.
 * @param coreOnly - Whether it keeps to its simple layouts (`ansicht: einfach`).
 * @param valueWidth - The width of the widest value in em of its size, as measured.
 * @param parts - What every row holds beside name and value, by the settings.
 * @returns The list.
 */
export const pointsList = (
    count: number,
    coreOnly = false,
    valueWidth = VALUE_WIDTH,
    parts: RowParts = {},
): PlannedList<PointParts> => ({
    ladder: [RUNG],
    count,
    nameFont: POINT_FONTS.name,
    rowNeed: rowNeedOf(valueWidth, parts),
    coreOnly,
});

/** The standard content of the Start-Anordnung: five entries. */
const STANDARD = pointsList(5);

/**
 * Whether a box shows the Start-Anordnung: Voll, a Liste of one column with all five entries.
 *
 * @param box - The measured box.
 * @returns Whether it does.
 */
function showsStart(box: MeasuredBox): boolean {
    if (listStage(box, STANDARD) !== 'voll') {
        return false;
    }
    const plan = listPlan('voll', box, STANDARD);
    return plan.form === 'liste' && plan.columns === 1 && plan.places === STANDARD.count;
}

/** The Start-Anordnung — a Liste of one column with five entries in Voll — with the start size. */
export const POINTS_START = startArrangementOf({
    least: listLeastBox(STANDARD),
    stage: box => listStage(box, STANDARD),
    shows: showsStart,
});
