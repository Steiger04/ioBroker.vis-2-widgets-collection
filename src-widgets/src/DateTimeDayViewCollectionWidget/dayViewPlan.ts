/**
 * The plan of the Tagesblick: its one size source (ADR-0122). From the box, the settings and the widths of its texts to the
 * size stage, the Maßstab and the start size; pure, it measures nothing.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPlan
 * @remarks
 * The parts stand in one column, drawn at the largest Maßstab their box holds — there is no upper end. The
 * time of day then takes whatever room is left.
 */
import { fixedTextWidths } from '../lib/datetime/textWidths';
import { fittingScale, leastScale } from '../lib/widgetFamily/scaleRule';
import { boxHolds, type MeasuredBox, type SizeRule, type SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

import { LIST, appointmentsNeed, listForms } from './appointmentsNeed';
import { clockNeed } from './clockNeed';
import { curveNeed } from './curveNeed';
import { DATE_LINE, dateForms, dateNeed, holdsMoon } from './dateNeed';
import type { Area, DayViewInput, DayViewSettings, PartNeed } from './dayViewPart';
import { dayViewTexts } from './dayViewTexts';
import { skyBandNeed } from './skyBandNeed';
import { SUN_FONT, sunNeed } from './sunNeed';

/** The needs of the parts, from top to bottom as the column draws them (`DayViewContent`). */
const COLUMN: readonly PartNeed[] = [clockNeed, dateNeed, curveNeed, skyBandNeed, sunNeed, appointmentsNeed];

/** The gap between two parts at Maßstab 1, in px. */
const GAP = 10;

/** The gap between two parts at a Maßstab, in px. */
export const columnGap = (scale: number): number => GAP * scale;

/** What the column needs at a Maßstab, in px; the time may have a Maßstab of its own. */
function columnNeed(scale: number, input: DayViewInput, clockScale = scale): MeasuredBox {
    const needs = COLUMN.flatMap(need => need(need === clockNeed ? clockScale : scale, input) ?? []);
    return {
        width: Math.max(...needs.map(need => need.width)),
        height: needs.reduce((sum, need) => sum + need.height, columnGap(scale) * (needs.length - 1)),
    };
}

/** The least Maßstab of the column: no text is smaller than 11 px there. */
const LEAST_SCALE = leastScale({ controls: [], texts: [DATE_LINE.date, DATE_LINE.week, SUN_FONT, LIST.when] });

/** Whether a box holds the column at its least Maßstab. */
const holds =
    (box: MeasuredBox) =>
    (input: DayViewInput): boolean =>
        boxHolds(box)(columnNeed(LEAST_SCALE, input));

/** The settings with some of them changed. */
const changed = (input: DayViewInput, data: DayViewInput['data']): DayViewInput => ({
    ...input,
    data: { ...input.data, ...data },
});

/**
 * What the column may show, the fullest first: the date is shortened before anything goes, then the list
 * loses its lines down to one, then the week goes, then the drawing of the sun, then its times, the last
 * appointment, the date last. A date too long for the width goes without taking the others along.
 */
function columnForms(input: DayViewInput): DayViewInput[] {
    const lists = listForms(input);
    const noWeek = changed(lists[lists.length - 1], { kalenderwocheZeigen: false });
    const noDrawing = { ...noWeek, sunDrawn: false };
    const noSun = changed(noDrawing, { sonnendarstellung: 'keine' });
    const noDate = changed(input, { datumZeigen: false });
    return [
        ...lists.flatMap(dateForms),
        ...dateForms(noWeek),
        ...dateForms(noDrawing),
        ...dateForms(noSun),
        ...dateForms({ ...noSun, hasAppointments: false }),
        ...listForms(noDate),
        changed(noDrawing, { datumZeigen: false }),
        { ...noDate, hasAppointments: false },
        { ...noDate, hasAppointments: false, sunDrawn: false },
    ];
}

/** The size stage of a box: Voll while it holds everything, of the list one line, at its least Maßstab. */
export const dayViewStage: SizeRule<DayViewInput> = (box, input) =>
    listForms(input).flatMap(dateForms).some(holds(box)) ? 'voll' : 'mini';

/** How the column is drawn in a box. */
export interface ColumnPlan {
    /** The Maßstab of everything but the time. */
    readonly scale: number;
    /** The Maßstab of the time, at least as large. */
    readonly clockScale: number;
    /** The settings without what has no room. */
    readonly input: DayViewInput;
    /** Where its lines may write: sun and stars keep off. */
    readonly texts: readonly Area[];
}

/** Where the lines of the column may write: it stands in the middle, only the time has an end of its own. */
function columnTexts(box: MeasuredBox, scale: number, input: DayViewInput, clockScale: number): Area[] {
    let top = (box.height - columnNeed(scale, input, clockScale).height) / 2;
    return COLUMN.flatMap(need => {
        const room = need(need === clockNeed ? clockScale : scale, input);
        const area = room && { left: 0, top, width: need === clockNeed ? room.width : box.width, height: room.height };
        top += room ? room.height + columnGap(scale) : 0;
        return area ?? [];
    });
}

/**
 * How the column is drawn in a box: what would be too small to read goes, what stands is as large as the
 * box holds.
 *
 * @param box - The measured box.
 * @param input - The settings and the widths of the texts.
 * @returns The plan.
 */
export function columnPlan(box: MeasuredBox, input: DayViewInput): ColumnPlan {
    const timeAlone = {
        ...changed(input, { datumZeigen: false, sonnendarstellung: 'keine' }),
        hasAppointments: false,
    };
    const shown = columnForms(input).find(holds(box)) ?? timeAlone;
    const full = dayViewStage(box, input) === 'voll';
    const hasMoon = (one: number): boolean => full && holdsMoon(one, shown, box.width);
    const scale = fittingScale(
        // Above its least size the date keeps the room for the moon, even without one: so the moon never
        // changes a size, and it goes before the date gets too small.
        one => boxHolds(box)(columnNeed(one, shown)) && (!full || one <= LEAST_SCALE || hasMoon(one)),
        Infinity,
    );
    const clockScale = fittingScale(one => boxHolds(box)(columnNeed(scale, shown, one)), Infinity);
    return {
        scale,
        clockScale,
        input: hasMoon(scale) ? shown : changed(shown, { mondZeigen: false }),
        texts: columnTexts(box, scale, shown, clockScale),
    };
}

/** The box a placed widget starts with: room for the day beside the time. */
const START_BOX: MeasuredBox = { width: 272, height: 304 };

/** The default settings in the language whose time of day is the longest then. */
const START_SETTINGS: DayViewSettings = { data: {}, lang: 'en', hasPlace: true };

/** With fixed widths: nothing can be measured while the widget types load. */
const startStage = (box: MeasuredBox): SizeStage =>
    dayViewStage(box, { ...START_SETTINGS, textWidths: fixedTextWidths(dayViewTexts(START_SETTINGS)) });

/** The Start-Anordnung with the start size and the Mini-Dialog's size. */
export const DAY_VIEW_START = startArrangementOf({
    least: START_BOX,
    stage: startStage,
    shows: box => boxHolds(box)(START_BOX) && startStage(box) === 'voll',
});
