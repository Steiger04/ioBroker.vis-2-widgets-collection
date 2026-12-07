/**
 * The plan of the Kalender: the Monatsblatt and below it the Tagesdetails of the Blicktag (ADR-0139 no. 2), by the
 * Maßstab rule of the family (ADR-0122).
 *
 * @module DateTimeCalendarCollectionWidget/calendarPlan
 * @remarks
 * Voll stands in the arrangement Hoch: the sheet is the Hauptanzeige and fills the width and what the Tagesdetails
 * leave of the height; the Tagesdetails have a head line and room for `termineAnzahl` rows (none without a
 * Terminquelle), reserved on every day. Their texts follow the Maßstab damped, as head lines do. Below the least
 * box of the sheet the Kalender is a tile. Counted with the settings, never with the day or the month: the size
 * never follows them. The smaller arrangements (Breit, Einfach, the ladder of rows and KW) are the size ticket's.
 * Pure; all sizes in px.
 */
import { appointmentCountOf } from '../lib/datetime/appointmentFields';
import { readCalendarData, type CalendarData } from '../lib/datetime/calendarFields';
import { MONTH_SHEET_LEAST_SCALE, monthSheetNeed } from '../lib/datetime/monthSheetPlan';
import { SCALE_BOUNDS, fittingScale, headScale } from '../lib/widgetFamily/scaleRule';
import type { MeasuredBox, SizeRule } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

/** The Tagesdetails at Maßstab 1, in px: the gap above, a line, the head line's and a row's texts. */
export const DETAILS_DESIGN = { gap: 8, line: 20, head: 14, title: 14, when: 13, whenGap: 8 } as const;

/** What a Kalender is planned by. */
export interface CalendarInput {
    readonly data: CalendarData;
    readonly lang: string;
    /** Whether a Terminquelle is chosen: only then the Tagesdetails have rows. */
    readonly listChosen: boolean;
}

/** The plan of the Kalender in its box. */
export interface CalendarPlan {
    /** Whether the box holds the sheet at its lower bound with the Tagesdetails. */
    readonly holds: boolean;
    /** The Maßstab of the sheet. */
    readonly scale: number;
    /** The rows of the Tagesdetails below their head line. */
    readonly rows: number;
    /** The room of the sheet. */
    readonly sheet: MeasuredBox;
    /** The Tagesdetails: their height, the gap above, a line and the sizes of their texts. */
    readonly details: {
        readonly height: number;
        readonly gap: number;
        readonly line: number;
        readonly head: number;
        readonly title: number;
        readonly when: number;
        readonly whenGap: number;
    };
}

/** The damped factor of the Tagesdetails at a Maßstab of the sheet: head lines grow up to 2.0, damped. */
const detailsFactorOf = (scale: number): number => headScale(Math.min(scale, SCALE_BOUNDS.max));

/** The rows of the Tagesdetails. */
const rowsOf = ({ data, listChosen }: CalendarInput): number =>
    listChosen ? appointmentCountOf(data.termineAnzahl) : 0;

/** The height of the Tagesdetails at a Maßstab of the sheet. */
const detailsHeightAt = (scale: number, rows: number): number =>
    detailsFactorOf(scale) * (DETAILS_DESIGN.gap + DETAILS_DESIGN.line * (1 + rows));

/**
 * The plan of the Kalender in a box.
 *
 * @param box - The box inside the Inhaltsabstand.
 * @param input - The settings.
 * @returns The plan; drawn at the lower bound where the box is smaller (`holds` false).
 */
export function calendarPlan(box: MeasuredBox, input: CalendarInput): CalendarPlan {
    const rows = rowsOf(input);
    const weekNumbers = input.data.kalenderwocheZeigen;
    const fitting = fittingScale(scale => {
        const need = monthSheetNeed(scale, weekNumbers);
        return need.width <= box.width && need.height + detailsHeightAt(scale, rows) <= box.height;
    }, Infinity);
    const holds = fitting >= MONTH_SHEET_LEAST_SCALE;
    const scale = holds ? fitting : MONTH_SHEET_LEAST_SCALE;
    const factor = detailsFactorOf(scale);
    const height = detailsHeightAt(scale, rows);
    return {
        holds,
        scale,
        rows,
        sheet: { width: box.width, height: Math.max(0, box.height - height) },
        details: {
            height,
            gap: DETAILS_DESIGN.gap * factor,
            line: DETAILS_DESIGN.line * factor,
            head: DETAILS_DESIGN.head * factor,
            title: DETAILS_DESIGN.title * factor,
            when: DETAILS_DESIGN.when * factor,
            whenGap: DETAILS_DESIGN.whenGap * factor,
        },
    };
}

/**
 * The stage of a box: Voll where the sheet holds with the Tagesdetails, else the tile.
 *
 * @param box - The box.
 * @param input - The settings.
 * @returns The stage.
 */
export const calendarStage: SizeRule<CalendarInput> = (box, input) =>
    calendarPlan(box, input).holds ? 'voll' : 'mini';

/** The settings of the Start-Anordnung: a Terminquelle, three rows, the KW column. */
const START: CalendarInput = {
    data: readCalendarData({ kalenderwocheZeigen: true }),
    lang: 'en',
    listChosen: true,
};

/** The least box of the Start-Anordnung. */
const START_LEAST: MeasuredBox = (() => {
    const need = monthSheetNeed(MONTH_SHEET_LEAST_SCALE, true);
    return { width: need.width, height: need.height + detailsHeightAt(MONTH_SHEET_LEAST_SCALE, rowsOf(START)) };
})();

/** The Start-Anordnung — Hoch, Voll, with the KW column and three rows — with the start size. */
export const CALENDAR_START = startArrangementOf({
    least: START_LEAST,
    stage: box => calendarStage(box, START),
    shows: box => calendarStage(box, START) === 'voll',
});
