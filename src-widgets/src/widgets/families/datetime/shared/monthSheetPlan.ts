/**
 * The plan of the Monatsblatt (ADR-0135 no. 7): its measures at a box, by the Maßstab rule (ADR-0122).
 *
 * @module widgets/families/datetime/shared/monthSheetPlan
 * @remarks
 * The canvas's measures are the design at Maßstab 1. Columns share the width, rows the height; the Maßstab is the
 * smaller of the two, so the disc stays round and in the middle of its cell. The grid is the Hauptanzeige and grows
 * without bound; the head (arrows, title, „Heute“) and the weekday names grow up to 2.0, the texts there damped. The
 * lower bound: day numbers of 11 px and cells of 34 px (a day is a control, Nachtrag 2026-12-07 of ADR-0122), arrows
 * never below 40 px. Below its smallest box the sheet does not hold and the type takes a smaller arrangement. The
 * size follows only the box, never the month: six rows always. With the Mondtage (ADR-0145 no. 5) a day's cell is
 * taller by the room of its moon above the disc; the columns stay. Pure.
 */
import { SCALE_BOUNDS, fittingScale, headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';

/** The measures at Maßstab 1, in px (the canvas „Monat“; weekday names 12 px instead of its 10). */
export const MONTH_SHEET_DESIGN = {
    /** Edge of a day's cell. */
    cell: 40,
    /** The disc of a chosen, viewed or bounding day. */
    disc: 32,
    /** The day number. */
    number: 13,
    /** The Terminmarke: a short bar under the number. */
    markWidth: 10,
    markHeight: 2,
    /** From the middle of the cell down to the middle of the bar. */
    markDrop: 10,
    /** The ring of today: its line and its gap around the disc. */
    ringLine: 2,
    ringGap: 1,
} as const;

/** The room of a Mondtag's moon above the disc at Maßstab 1, in px: the cell is taller by it. */
const MOON = 14;

/** The head and the weekday row at Maßstab 1, in px; they grow up to 2.0. */
const HEAD_DESIGN = { head: 44, arrow: 44, title: 15, heute: 13, weekday: 12, weekdayRow: 20 } as const;

/** Six rows, seven days; the KW column takes a column of its own. */
const ROWS = 6;
const DAYS = 7;

/** A day is a control whose least edge is 34 px (spec „Monatsblatt“ → Maße: cell ≈ 34 px). */
const LEAST_CELL = 34;

/** The least Maßstab: day numbers of 11 px, cells of 34 px, the damped head texts of 11 px. */
const LEAST_SCALE = leastScale(
    {
        controls: [MONTH_SHEET_DESIGN.cell],
        texts: [MONTH_SHEET_DESIGN.number],
        damped: [HEAD_DESIGN.weekday, HEAD_DESIGN.heute, HEAD_DESIGN.title],
    },
    LEAST_CELL,
);

/** Widths of the sheet's texts in em, as measured (`widgets/families/datetime/shared/textWidths`). */
export interface MonthSheetTextWidths {
    /** The widest short weekday name („Mo“, „Mon“). */
    readonly weekdayShort?: number;
    /** The text of the „Heute“ button. */
    readonly heute?: number;
}

/** What the sheet is planned for. */
export interface MonthSheetBox {
    readonly width: number;
    readonly height: number;
    /** Whether it shows the KW column. */
    readonly weekNumbers: boolean;
    /** Whether every day shows its moon (the Mondtage). */
    readonly moons?: boolean;
    readonly textWidths?: MonthSheetTextWidths;
}

/** The measures of the sheet in its box, in px. */
export interface MonthSheetPlan {
    /** The Maßstab of the grid. */
    readonly scale: number;
    /** Whether the box holds the sheet at its lower bound or above; else it is drawn at the bound and overflows. */
    readonly holds: boolean;
    readonly columns: number;
    readonly cellWidth: number;
    readonly cellHeight: number;
    readonly disc: number;
    readonly number: number;
    readonly markWidth: number;
    readonly markHeight: number;
    readonly markDrop: number;
    readonly ringLine: number;
    readonly ringGap: number;
    /** With the Mondtage: the edge of a day's moon, the room above its disc. */
    readonly moon?: number;
    readonly head: number;
    readonly arrow: number;
    readonly title: number;
    readonly heute: number;
    /** The room kept for the „Heute“ button, shown or not. */
    readonly heuteWidth: number;
    readonly weekday: number;
    readonly weekdayRow: number;
    /** Whether the weekday names are the narrow ones („M“): the short ones do not fit their column. */
    readonly narrowWeekdays: boolean;
}

/** Fixed widths in em while nothing is measured. */
const FIXED_WIDTHS = { weekdayShort: 2.2, heute: 3.2 } as const;

/** Room around the „Heute“ text and around a weekday name, in em of its text. */
const BUTTON_PADDING = 1;
const NAME_PADDING = 0.3;

/** The measures of the head and the weekday row. */
type HeadMeasures = Pick<MonthSheetPlan, 'head' | 'arrow' | 'title' | 'heute' | 'weekday' | 'weekdayRow'>;

/** The head's measures at a Maßstab of the grid: up to 2.0, the texts damped, the arrows never below 40 px. */
function headAt(scale: number): HeadMeasures {
    const bounded = Math.min(scale, SCALE_BOUNDS.max);
    const damped = headScale(bounded);
    const arrow = Math.max(SCALE_BOUNDS.minControl, HEAD_DESIGN.arrow * bounded);
    return {
        head: Math.max(arrow, HEAD_DESIGN.head * bounded),
        arrow,
        title: HEAD_DESIGN.title * damped,
        heute: HEAD_DESIGN.heute * damped,
        weekday: HEAD_DESIGN.weekday * damped,
        weekdayRow: HEAD_DESIGN.weekdayRow * damped,
    };
}

/** The height of a row at Maßstab 1: a cell, with the Mondtage and its moon. */
const rowOf = (moons: boolean): number => MONTH_SHEET_DESIGN.cell + (moons ? MOON : 0);

/** The height of the sheet at a Maßstab. */
function heightAt(scale: number, moons = false): number {
    const { head, weekdayRow } = headAt(scale);
    return head + weekdayRow + ROWS * rowOf(moons) * scale;
}

/** The least Maßstab of the sheet: below it the box does not hold it. */
export const MONTH_SHEET_LEAST_SCALE = LEAST_SCALE;

/**
 * What the sheet needs at a Maßstab, for a type that lays it out beside other parts.
 *
 * @param scale - The Maßstab of the grid.
 * @param weekNumbers - Whether it shows the KW column.
 * @param moons - Whether every day shows its moon.
 * @returns Width and height in px.
 */
export const monthSheetNeed = (
    scale: number,
    weekNumbers: boolean,
    moons = false,
): { width: number; height: number } => ({
    width: (DAYS + (weekNumbers ? 1 : 0)) * MONTH_SHEET_DESIGN.cell * scale,
    height: heightAt(scale, moons),
});

/**
 * The plan of the sheet in its box.
 *
 * @param box - The box, whether it shows the KW column, and the measured text widths.
 * @param box.width - Its width in px.
 * @param box.height - Its height in px.
 * @param box.weekNumbers - Whether it shows the KW column.
 * @param box.moons - Whether every day shows its moon.
 * @param box.textWidths - The measured text widths; fixed ones where left out.
 * @returns Its measures; drawn at the lower bound where the box is smaller (`holds` false).
 */
export function monthSheetPlan({
    width,
    height,
    weekNumbers,
    moons = false,
    textWidths = {},
}: MonthSheetBox): MonthSheetPlan {
    const columns = DAYS + (weekNumbers ? 1 : 0);
    const fitting = fittingScale(
        scale => columns * MONTH_SHEET_DESIGN.cell * scale <= width && heightAt(scale, moons) <= height,
        Infinity,
    );
    const holds = fitting >= LEAST_SCALE;
    const scale = holds ? fitting : LEAST_SCALE;
    const head = headAt(scale);
    const cellWidth = Math.max(width / columns, MONTH_SHEET_DESIGN.cell * scale);
    const cellHeight = Math.max((height - head.head - head.weekdayRow) / ROWS, rowOf(moons) * scale);
    const weekdayShort = textWidths.weekdayShort ?? FIXED_WIDTHS.weekdayShort;
    return {
        scale,
        holds,
        columns,
        cellWidth,
        cellHeight,
        ...scaled(MONTH_SHEET_DESIGN, scale),
        ...(moons && { moon: MOON * scale }),
        ...head,
        heuteWidth: ((textWidths.heute ?? FIXED_WIDTHS.heute) + BUTTON_PADDING) * head.heute,
        narrowWeekdays: (weekdayShort + NAME_PADDING) * head.weekday > cellWidth,
    };
}

/**
 * The smallest box of the sheet: at its lower bound, without the Inhaltsabstand.
 *
 * @param weekNumbers - Whether it shows the KW column.
 * @returns Width and height in whole px.
 */
export const leastMonthSheetBox = (weekNumbers: boolean): { width: number; height: number } => ({
    width: Math.ceil((DAYS + (weekNumbers ? 1 : 0)) * MONTH_SHEET_DESIGN.cell * LEAST_SCALE - 1e-9),
    height: Math.ceil(heightAt(LEAST_SCALE) - 1e-9),
});
