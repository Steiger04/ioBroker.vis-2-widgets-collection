/**
 * The sizes of the Servicemeldungen: its Voll design size, its start size and its size rule (ADR-0122).
 *
 * @module HeatingServiceMessagesCollectionWidget/serviceMessagesStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box and the start
 * size is the design's (480 × 520) plus the standard Inhaltsabstand; the type's plan function
 * replaces both (its size-stage ticket). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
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
