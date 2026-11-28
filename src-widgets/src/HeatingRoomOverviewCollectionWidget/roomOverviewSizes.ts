/**
 * The sizes of the Raumübersicht: its Voll design size and the measures of its parts (ADR-0122,
 * Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module HeatingRoomOverviewCollectionWidget/roomOverviewSizes
 * @remarks
 * The one place the type's sizes come from; no part sets a size of its own. For now the type draws
 * one fixed raster at the design measures (Maßstab 1); its plan per box replaces this with the
 * arrangements and their Maßstab. The parts follow the family's bounds (`SCALE_BOUNDS`: ± not
 * below 40 px, no font below 11 px). Measures named `…Units` are in the theme's spacing units, the
 * others in px. Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { kartenkopfSizes, PILL_DESIGN, type KartenkopfSizes } from '../lib/heating/partSizes';
import type { MeasuredBox } from '../lib/heating/stageRule';
import type { ZoneLineSizes } from '../lib/heating/ZoneLine';

/** The Voll design size of the content (920 × 520: six entries in three columns); the dialog's size. */
export const ROOM_OVERVIEW_FULL_SIZE: MeasuredBox = { width: 920, height: 520 };

/**
 * The start size of a placed Raumübersicht: the Voll design size with the standard Inhaltsabstand
 * on both sides, at the standard spacing of 8 px.
 */
export const ROOM_OVERVIEW_START_SIZE: MeasuredBox = {
    width: ROOM_OVERVIEW_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: ROOM_OVERVIEW_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/** The design measures of the fixed raster and its entry cards. */
export const ROOM_OVERVIEW_DESIGN = {
    /** The raster's columns. */
    columns: 3,
    /** Between the Kartenkopf and the raster, and between two cards. */
    gapUnits: 1.5,
    /** The entry card's least height (the design's card). */
    cardHeight: 190,
    /** The entry card's inner padding and the gap between its rows. */
    cardPadUnits: 1.5,
    cardGapUnits: 0.75,
    /** The entry card's corner radius: the rule of the pills (no Collection surface). */
    cardRadius: PILL_DESIGN.radius,
    /** The factor of the entry card's head row (name and chip) on the Kartenkopf's design. */
    cardHeadFactor: 0.8,
    /** The actual temperature's font, the humidity's font and its symbol. */
    actual: 28,
    humidity: 13.5,
    humidityIcon: 16,
    /** The set-point bar: its label, its value, the ± keys and their symbol. */
    setpointLabel: 12,
    setpointValue: 16,
    step: 40,
    stepIcon: 20,
    /** Between ± and the set-point. */
    stepGapUnits: 1,
} as const;

/** The short line's design measures. */
const ZONE_LINE_DESIGN: ZoneLineSizes = {
    font: 12.5,
    sign: 14,
    gapUnits: 0.5,
    radius: 8,
    padXUnits: 0.75,
    padYUnits: 0.25,
};

/** The sizes the parts of the Raumübersicht draw at. */
export interface RoomOverviewSizes {
    readonly head: KartenkopfSizes;
    readonly cardHead: KartenkopfSizes;
    readonly line: ZoneLineSizes;
    readonly design: typeof ROOM_OVERVIEW_DESIGN;
}

/**
 * The sizes of the fixed raster.
 *
 * @returns The Kartenkopf's, the card head's, the short line's and the raster's measures.
 */
export const roomOverviewSizes = (): RoomOverviewSizes => ({
    head: kartenkopfSizes(1),
    cardHead: kartenkopfSizes(ROOM_OVERVIEW_DESIGN.cardHeadFactor),
    line: ZONE_LINE_DESIGN,
    design: ROOM_OVERVIEW_DESIGN,
});
