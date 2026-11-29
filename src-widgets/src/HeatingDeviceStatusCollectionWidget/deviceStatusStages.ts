/**
 * The sizes of the Gerätestatus: its Voll design size, its start size and its size rule (ADR-0122).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box and the start
 * size is the design's (440 × 780) plus the standard Inhaltsabstand; the type's plan function
 * replaces both (its size-stage ticket). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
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
