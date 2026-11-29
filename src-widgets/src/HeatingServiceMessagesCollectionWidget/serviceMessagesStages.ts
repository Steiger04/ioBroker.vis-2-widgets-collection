/**
 * The sizes of the Servicemeldungen: its Voll design size, its start size and its size rule (ADR-0122).
 *
 * @module HeatingServiceMessagesCollectionWidget/serviceMessagesStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box, the start
 * size is the design's (480 × 520) plus the standard Inhaltsabstand and the parts take their design
 * measures at factor 1 ({@link serviceMessagesSizes}); the type's plan function replaces all three
 * (its size-stage ticket). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { kartenkopfSizes, type KartenkopfSizes } from '../lib/heating/partSizes';
import type { MeasuredBox, SizeRule } from '../lib/heating/stageRule';

/** The Voll design size of the content; the dialog's size. */
export const SERVICE_MESSAGES_FULL_SIZE: MeasuredBox = { width: 480, height: 520 };

/**
 * The start size of a placed Servicemeldungen: the Voll design size with the standard Inhaltsabstand on
 * both sides, at the standard spacing of 8 px. Its style and its KI-Leitfaden name it.
 */
export const SERVICE_MESSAGES_START_SIZE: MeasuredBox = {
    width: SERVICE_MESSAGES_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: SERVICE_MESSAGES_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/**
 * The type's size rule: Voll for every box until its plan chooses the stage.
 *
 * @returns Voll.
 */
export const serviceMessagesStage: SizeRule<null> = () => 'voll';

/** The design measures of a row of the list and of the footer, in px (spacing in units). */
export const SERVICE_MESSAGES_DESIGN = {
    /** A row's height. */
    row: 72,
    /** The round symbol and the triangle in it. */
    symbol: 40,
    sign: 20,
    /** The row's text and its „Gerät · seit“ line. */
    text: 14.5,
    detail: 12.5,
    /** „Quittieren“ / „Alle quittieren“: the button's height, its font and its side padding (units). */
    action: 32,
    actionFont: 12.5,
    actionPadUnits: 1.5,
    /** The footer's height and font; the empty list's font. */
    footer: 44,
    footerFont: 12.5,
    empty: 15,
    /** Between symbol and text, between head, list and footer. */
    gapUnits: 1.5,
} as const;

/** The measures of the list's parts as drawn. */
export type ServiceMessagesPartSizes = { readonly [Key in keyof typeof SERVICE_MESSAGES_DESIGN]: number };

/** Every size the Voll stage draws with. */
export interface ServiceMessagesSizes {
    readonly head: KartenkopfSizes;
    readonly list: ServiceMessagesPartSizes;
}

/**
 * The sizes of the Voll stage: the design's, at factor 1 until the plan scales them.
 *
 * @returns The sizes.
 */
export function serviceMessagesSizes(): ServiceMessagesSizes {
    return { head: kartenkopfSizes(1), list: SERVICE_MESSAGES_DESIGN };
}
