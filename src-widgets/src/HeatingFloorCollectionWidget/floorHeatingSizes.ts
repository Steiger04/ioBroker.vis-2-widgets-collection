/**
 * The sizes of the Fußbodenheizung: its Voll design size and the measures of its parts (ADR-0122,
 * Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module HeatingFloorCollectionWidget/floorHeatingSizes
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. For now the type draws
 * one fixed layout at the design measures (Maßstab 1); its plan per box replaces this with the
 * arrangements and their Maßstab. The parts follow the family's bounds (`SCALE_BOUNDS`: ± not
 * below 40 px, no font below 11 px). Measures named `…Units` are in the theme's spacing units, the
 * others in px. Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { KARTENKOPF_DESIGN, kartenkopfSizes, PILL_DESIGN, type KartenkopfSizes } from '../lib/heating/partSizes';
import type { MeasuredBox } from '../lib/heating/stageRule';

/** The Voll design size of the content (920 × 500: twelve circuits, four zones); the dialog's size. */
export const FLOOR_HEATING_FULL_SIZE: MeasuredBox = { width: 920, height: 500 };

/**
 * The start size of a placed Fußbodenheizung: the Voll design size with the standard Inhaltsabstand
 * on both sides, at the standard spacing of 8 px.
 */
export const FLOOR_HEATING_START_SIZE: MeasuredBox = {
    width: FLOOR_HEATING_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: FLOOR_HEATING_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/** The design measures of the fixed layout. */
export const FLOOR_HEATING_DESIGN = {
    /** Between the Kartenkopf, the circuit bars, the zone buttons and the detail bar. */
    gapUnits: 1.5,
    /** Between two circuit bars. */
    barGapUnits: 1,
    /** The least height of a bar's track; it grows with the box. */
    barTrack: 96,
    /** A bar's track: its widest, its corner radius. */
    barWidth: 56,
    barRadius: 8,
    /** A bar's value above and its label below, with their lines. */
    barValue: 13,
    barValueLine: 18,
    barLabel: 12,
    barLabelLine: 16,
    /** Between value, track and label. */
    barTextGapUnits: 0.5,
    /** The opacity of a circuit outside the selected zone. */
    dimmedOpacity: 0.35,
    /** A zone button: height, name font, actual font, inner padding, corner radius (the pills' rule). */
    zoneHeight: PILL_DESIGN.height,
    zoneName: 13.5,
    zoneActual: 13,
    zonePadUnits: 1.5,
    zoneRadius: PILL_DESIGN.radius,
    zoneSign: 9,
    /** Between two zone buttons, and between name, actual and triangle in a button. */
    zoneGapUnits: 1,
    zoneInnerGapUnits: 0.75,
    /** The detail bar: inner padding, corner radius, its name, labels and values. */
    detailPadUnits: 1.5,
    detailRadius: PILL_DESIGN.radius,
    detailName: 15,
    detailLabel: 12,
    detailValue: 15,
    /** Between the parts of the detail bar. */
    detailGapUnits: 2,
    /** The set-point, the ± keys and their symbol, between ± and the set-point. */
    setpointValue: 16,
    step: 40,
    stepIcon: 20,
    stepGapUnits: 1,
} as const;

/**
 * The least height of the fixed layout's content: the Kartenkopf (its symbol row), a bar at its least
 * track with value and label, one row of zone buttons and the detail bar, with the gaps between.
 */
export const FLOOR_HEATING_LEAST_HEIGHT =
    KARTENKOPF_DESIGN.symbol +
    3 * FLOOR_HEATING_DESIGN.gapUnits * 8 +
    FLOOR_HEATING_DESIGN.barValueLine +
    FLOOR_HEATING_DESIGN.barTrack +
    FLOOR_HEATING_DESIGN.barLabelLine +
    2 * FLOOR_HEATING_DESIGN.barTextGapUnits * 8 +
    FLOOR_HEATING_DESIGN.zoneHeight +
    FLOOR_HEATING_DESIGN.step +
    2 * FLOOR_HEATING_DESIGN.detailPadUnits * 8;

/** The sizes the parts of the Fußbodenheizung draw at. */
export interface FloorHeatingSizes {
    readonly head: KartenkopfSizes;
    readonly design: typeof FLOOR_HEATING_DESIGN;
}

/**
 * The sizes of the fixed layout.
 *
 * @returns The Kartenkopf's and the layout's measures.
 */
export const floorHeatingSizes = (): FloorHeatingSizes => ({
    head: kartenkopfSizes(1),
    design: FLOOR_HEATING_DESIGN,
});
