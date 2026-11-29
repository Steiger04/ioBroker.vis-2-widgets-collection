/**
 * The sizes of the Gerätestatus: its Voll design size, its start size and its size rule (ADR-0122).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box, the start
 * size is the design's (440 × 780) plus the standard Inhaltsabstand, and Voll draws at the design's
 * measures (factor 1, {@link deviceStatusVollSizes}); the type's plan function replaces all three (its
 * size-stage ticket). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { kartenkopfSizes, type KartenkopfSizes } from '../lib/heating/partSizes';
import { scaled } from '../lib/heating/scaleRule';
import type { MeasuredBox, SizeRule } from '../lib/heating/stageRule';

/** The Voll design size of the content; the dialog's size. */
export const DEVICE_STATUS_FULL_SIZE: MeasuredBox = { width: 440, height: 780 };

/**
 * The start size of a placed Gerätestatus: the Voll design size with the standard Inhaltsabstand on
 * both sides, at the standard spacing of 8 px. Its style and its KI-Leitfaden name it.
 */
export const DEVICE_STATUS_START_SIZE: MeasuredBox = {
    width: DEVICE_STATUS_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: DEVICE_STATUS_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/**
 * The type's size rule: Voll for every box until its plan chooses the stage.
 *
 * @returns Voll.
 */
export const deviceStatusStage: SizeRule<null> = () => 'voll';

/**
 * The design measures of Voll's Meldungsbox and condition groups (the design canvas, artboard Status:
 * rows of 40 px on an Erhöhte Fläche, group headings in small capitals, a Meldung with its triangle and
 * its „seit“ line).
 */
const DEVICE_STATUS_DESIGN = {
    /** Between the regions (head, Meldungsbox, groups) and between the groups, in spacing units. */
    regionGapUnits: 1.75,
    /** A Meldung of the box: its inner padding across and along, its radius, its texts, its triangle. */
    messagePadXUnits: 1.75,
    messagePadYUnits: 1,
    messageRadius: 16,
    messageTitle: 14.5,
    messageSince: 12.5,
    messageSign: 22,
    /** Between two Meldungen, and between the triangle and the texts, in spacing units. */
    messageGapUnits: 1,
    /** A group heading and the gap below it. */
    groupHeading: 11.5,
    groupGapUnits: 1,
    /** A group's surface: its inner padding across, its radius. */
    groupPadXUnits: 1.75,
    groupRadius: 16,
    /** A row: its height, its label and value fonts, the gap between its parts. */
    row: 40,
    rowLabel: 14,
    rowValue: 14.5,
    rowGapUnits: 1,
    /** A toned value's capsule: its inner padding across, its font. */
    markPadXUnits: 1.25,
    markValue: 13,
} as const;

/** The sizes of Voll's Meldungsbox and groups. */
export type DeviceStatusPartSizes = { readonly [Key in keyof typeof DEVICE_STATUS_DESIGN]: number };

/** The sizes of all parts Voll draws with. */
export interface DeviceStatusSizes {
    /** The Kartenkopf. */
    readonly head: KartenkopfSizes;
    /** The Meldungsbox and the groups. */
    readonly parts: DeviceStatusPartSizes;
}

/**
 * The sizes Voll draws with: the design's, until the type's plan scales them by the box.
 *
 * @returns The sizes at factor 1.
 */
export function deviceStatusVollSizes(): DeviceStatusSizes {
    return { head: kartenkopfSizes(1), parts: scaled(DEVICE_STATUS_DESIGN, 1) };
}
