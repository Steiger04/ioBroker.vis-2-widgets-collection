/**
 * The plan of the Zeitraum, as far as this stage of it goes: Voll with the name and the switch, the Lagezeile in two
 * parts, the bar, Von and Bis side by side or stacked, and the Dauer-Pillen; Einfach with the name, the Lagezeile
 * and Von–Bis as text; below that the tile.
 *
 * @module DateTimePeriodCollectionWidget/periodPlan
 * @remarks
 * Start values at Maßstab 1, all sizes in px. The Maßstab, the arrangements Hoch and Quer, the ladder of Einfach and
 * the longest Lagezeile per language belong to the size ticket of the Zeitraum; until then the plan counts fixed
 * sizes, never the values or the Lage, so the size never follows them. Pure.
 */
import { CONTROL_EDGE } from '../lib/datetime/controlEdge';
import { PILL_DESIGN } from '../lib/widgetFamily/pillSizes';
import type { MeasuredBox, SizeRule } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

/** The sizes of the face at Maßstab 1 (Startwerte). */
export const PERIOD_DESIGN = {
    /** The name line, beside the switch. */
    name: 16,
    nameLine: 1.3,
    /** The first part of the Lagezeile, the Hauptanzeige. */
    lage: 20,
    lageLine: 1.25,
    /** Its second part. */
    second: 14,
    secondLine: 1.3,
    /** The bar's room: the now mark stands as high. */
    bar: 16,
    /** A field: its caption, its value, padding and line. */
    caption: 12,
    captionLine: 1.3,
    value: 16,
    valueLine: 1.3,
    fieldPad: 6,
    fieldWidth: 168,
    /** Between two parts. */
    gap: 8,
} as const;

const D = PERIOD_DESIGN;

/** The height of a field. */
export const FIELD_HEIGHT = D.caption * D.captionLine + D.value * D.valueLine + 2 * D.fieldPad + 2;

/** The height of the Lagezeile in both parts. */
const LAGE_HEIGHT = D.lage * D.lageLine + D.second * D.secondLine;

/** Voll with the fields side by side. */
const BESIDE: MeasuredBox = {
    width: 2 * D.fieldWidth + D.gap,
    height: CONTROL_EDGE + LAGE_HEIGHT + D.bar + FIELD_HEIGHT + PILL_DESIGN.height + 4 * D.gap,
};

/** Voll with the fields stacked. */
const STACKED: MeasuredBox = {
    width: 272,
    height: BESIDE.height + FIELD_HEIGHT + D.gap,
};

/** Einfach: name, Lagezeile, Von–Bis as text. */
const EINFACH: MeasuredBox = {
    width: 160,
    height: D.name * D.nameLine + LAGE_HEIGHT + D.value * D.valueLine + 2 * D.gap,
};

/** Whether a box holds a need. */
const holds = (box: MeasuredBox, need: MeasuredBox): boolean => box.width >= need.width && box.height >= need.height;

/**
 * Whether Von and Bis stand side by side in a box of Voll.
 *
 * @param box - The box.
 * @returns Whether they do.
 */
export const fieldsBeside = (box: MeasuredBox): boolean => holds(box, BESIDE);

/**
 * The stage of a box.
 *
 * @param box - The box inside the Inhaltsabstand.
 * @returns Voll, Einfach or the tile.
 */
export const periodStage: SizeRule<unknown> = box => {
    if (holds(box, BESIDE) || holds(box, STACKED)) {
        return 'voll';
    }
    return holds(box, EINFACH) ? 'einfach' : 'mini';
};

/** The Start-Anordnung — Voll, Von and Bis side by side — with the start size (Startwert until the size ticket). */
export const PERIOD_START = startArrangementOf({
    least: BESIDE,
    stage: box => periodStage(box, undefined),
    shows: box => periodStage(box, undefined) === 'voll' && fieldsBeside(box),
});
