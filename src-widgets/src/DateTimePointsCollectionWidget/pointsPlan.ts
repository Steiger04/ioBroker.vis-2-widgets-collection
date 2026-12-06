/**
 * How the Zeitpunkte lay out their rows in a box: the plan rule of the lists (`lib/datetime/listPlan`) with the rows
 * of the Zeitpunkte, and the Start-Anordnung.
 *
 * @module DateTimePointsCollectionWidget/pointsPlan
 * @remarks
 * A row shows its name and its value, the value at least 1.5 times as large as the name (ADR-0122 Nachtrag „the
 * lists at little room“). Every entry set up counts, hidden and empty ones too, so the size never follows the day.
 * The widest value is counted with a fixed width until the widths of the Zeitpunkte are measured. Pure.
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

/** The width of the widest value, in em of its size („3 Std. 12 Min.“, „vor 23 Std. 59 Min.“). */
const VALUE_WIDTH = 7;

/** What a row shows: its name and its value, nothing that may give way. */
export type PointParts = Readonly<Record<string, never>>;

/** The one rung of the rows: they leave out nothing. */
const RUNG = {
    parts: {},
    least: leastScale({ controls: [], texts: [POINT_FONTS.name] }),
    leavesOut: false,
} as const;

/**
 * What one row needs in a form.
 *
 * @param form - Lying (name beside value) or standing (name above value).
 * @param _parts - What it shows.
 * @param scale - The Maßstab of the name.
 * @param valueFont - The size of the value in px.
 * @returns The box in px.
 */
function rowNeed(form: ListForm, _parts: PointParts, scale: number, valueFont: number): MeasuredBox {
    const name = { width: NAME_LEAST * scale, height: POINT_FONTS.name * POINT_FONTS.nameLine * scale };
    const value = { width: VALUE_WIDTH * valueFont, height: valueFont * POINT_FONTS.valueLine };
    return form === 'liste'
        ? { width: name.width + NAME_GAP * scale + value.width, height: Math.max(name.height, value.height) }
        : { width: Math.max(name.width, value.width), height: name.height + value.height };
}

/**
 * The list of a Zeitpunkte widget for the plan rule.
 *
 * @param count - The entries set up.
 * @param coreOnly - Whether it keeps to its simple layouts (`ansicht: einfach`).
 * @returns The list.
 */
export const pointsList = (count: number, coreOnly = false): PlannedList<PointParts> => ({
    ladder: [RUNG],
    count,
    nameFont: POINT_FONTS.name,
    rowNeed,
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
