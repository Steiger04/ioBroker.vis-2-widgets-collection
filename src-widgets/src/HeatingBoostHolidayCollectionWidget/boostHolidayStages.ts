/**
 * The sizes of the Boost und Urlaub: its Voll design size, its start size and its size rule (ADR-0122).
 *
 * @module HeatingBoostHolidayCollectionWidget/boostHolidayStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box and the start
 * size is the design's (800 × 400) plus the standard Inhaltsabstand; the type's plan function
 * replaces both (its size-stage ticket). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import type { MeasuredBox, SizeRule } from '../lib/heating/stageRule';

/** The Voll design size of the content; the dialog's size. */
export const BOOST_HOLIDAY_FULL_SIZE: MeasuredBox = { width: 800, height: 400 };

/**
 * The start size of a placed Boost und Urlaub: the Voll design size with the standard Inhaltsabstand on
 * both sides, at the standard spacing of 8 px. Its style and its KI-Leitfaden name it.
 */
export const BOOST_HOLIDAY_START_SIZE: MeasuredBox = {
    width: BOOST_HOLIDAY_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: BOOST_HOLIDAY_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/**
 * The type's size rule: Voll for every box until its plan chooses the stage.
 *
 * @returns Voll.
 */
export const boostHolidayStage: SizeRule<null> = () => 'voll';
