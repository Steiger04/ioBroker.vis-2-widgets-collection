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

/** The sizes at Maßstab 1 in px, and the lines in em. */
export const POINT_FONTS = { name: 16, nameLine: 1.3, valueLine: 1.15 } as const;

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
 * @param progress - Whether an entry has a place for a Fortschritt: then every row holds it under the value.
 * @returns What a row needs in a form at a Maßstab with the value at a size in px.
 */
const rowNeedOf =
    (valueWidth: number, progress: boolean) =>
    (form: ListForm, _parts: PointParts, scale: number, valueFont: number): MeasuredBox => {
        const name = { width: NAME_LEAST * scale, height: POINT_FONTS.name * POINT_FONTS.nameLine * scale };
        const under = progress
            ? POINT_PROGRESS.gap * scale + Math.max(POINT_PROGRESS.least, POINT_PROGRESS.height * scale)
            : 0;
        const value = { width: valueWidth * valueFont, height: valueFont * POINT_FONTS.valueLine + under };
        return form === 'liste'
            ? { width: name.width + NAME_GAP * scale + value.width, height: Math.max(name.height, value.height) }
            : { width: Math.max(name.width, value.width), height: name.height + value.height };
    };

/**
 * The list of a Zeitpunkte widget for the plan rule.
 *
 * @param count - The entries set up.
 * @param coreOnly - Whether it keeps to its simple layouts (`ansicht: einfach`).
 * @param valueWidth - The width of the widest value in em of its size, as measured.
 * @param progress - Whether an entry has a place for a Fortschritt, by its settings.
 * @returns The list.
 */
export const pointsList = (
    count: number,
    coreOnly = false,
    valueWidth = VALUE_WIDTH,
    progress = false,
): PlannedList<PointParts> => ({
    ladder: [RUNG],
    count,
    nameFont: POINT_FONTS.name,
    rowNeed: rowNeedOf(valueWidth, progress),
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
