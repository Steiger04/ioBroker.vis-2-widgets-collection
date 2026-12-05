/**
 * The plan of the Tagesblick: its one size source (ADR-0122). From the box, the settings and the widths of its texts to the
 * size stage, the Maßstab and the start size; pure, it measures nothing.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPlan
 * @remarks
 * The parts stand in one column, drawn at the largest Maßstab their box holds — there is no upper end.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import { fittingScale } from '../lib/widgetFamily/scaleRule';
import { boxHolds, type MeasuredBox, type SizeRule, type SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

import { clockNeed } from './clockNeed';
import type { DayViewInput, DayViewSettings, PartNeed } from './dayViewPart';
import { dayViewTexts } from './dayViewTexts';

/** The needs of the parts, from top to bottom as the column draws them (`DayViewContent`). */
const COLUMN: readonly PartNeed[] = [clockNeed];

/** The gap between two parts at Maßstab 1, in px. */
const GAP = 10;

/** The gap between two parts at a Maßstab, in px. */
export const columnGap = (scale: number): number => GAP * scale;

/** What the column needs at a Maßstab, in px. */
function columnNeed(scale: number, input: DayViewInput): MeasuredBox {
    const needs = COLUMN.flatMap(need => need(scale, input) ?? []);
    return {
        width: Math.max(...needs.map(need => need.width)),
        height: needs.reduce((sum, need) => sum + need.height, columnGap(scale) * (needs.length - 1)),
    };
}

/**
 * The Maßstab the column is drawn at: the largest its box holds.
 *
 * @param box - The measured box.
 * @param input - The settings and the widths of the texts.
 * @returns The Maßstab.
 */
export const columnScale = (box: MeasuredBox, input: DayViewInput): number =>
    fittingScale(scale => boxHolds(box)(columnNeed(scale, input)), Infinity);

/** The least Maßstab of the column: the time is 45 px high there. */
const LEAST_SCALE = 0.7;

/** The size stage of a box: Voll while it holds the column at its least Maßstab, else the tile. */
export const dayViewStage: SizeRule<DayViewInput> = (box, input) =>
    boxHolds(box)(columnNeed(LEAST_SCALE, input)) ? 'voll' : 'mini';

/** The box a placed widget starts with: room for the day beside the time. */
const START_BOX: MeasuredBox = { width: 272, height: 304 };

/** The default settings in the language whose time of day is the longest then. */
const START_SETTINGS: DayViewSettings = { data: {}, lang: 'en' };

/** With fixed widths: nothing can be measured while the widget types load. */
const startStage = (box: MeasuredBox): SizeStage =>
    dayViewStage(box, { ...START_SETTINGS, textWidths: fixedTextWidths(dayViewTexts(START_SETTINGS)) });

/** The Start-Anordnung with the start size and the Mini-Dialog's size. */
export const DAY_VIEW_START = startArrangementOf({
    least: START_BOX,
    stage: startStage,
    shows: box => boxHolds(box)(START_BOX) && startStage(box) === 'voll',
});
