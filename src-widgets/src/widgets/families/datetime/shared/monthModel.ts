/**
 * The model of the Monatsblatt (ADR-0135): the 42 calendar days of a month's sheet, the ISO week of each row and
 * which day is today, foreign or a weekend day; and the sheet's home month.
 *
 * @module widgets/families/datetime/shared/monthModel
 * @remarks
 * Days are calendar days (`widgets/families/datetime/shared/calendarDay`), whole numbers from 1 January 1970; a month is counted as
 * `year * 12 + month` (month 0 = January), so months compare, and are paged, as numbers. Pure.
 */
import { dateOf, dayOfDate, isoWeekOf } from './calendarDay';

/** A month: `year * 12 + month`, month 0 = January. */
export type Month = number;

/** Six rows of seven days: the sheet never follows the length of its month. */
const ROWS = 6;
const WEEK = 7;

/** One day of the sheet. */
export interface SheetDay {
    /** The calendar day. */
    readonly day: number;
    /** Its day of the month, 1 to 31. */
    readonly date: number;
    /** A day of the month before or after: shown, but inactive. */
    readonly foreign: boolean;
    /** Saturday or Sunday. */
    readonly weekend: boolean;
    /** Today in the zone of the widget. */
    readonly today: boolean;
}

/** The sheet of a month. */
export interface MonthModel {
    readonly month: Month;
    /** 42 days from the Wochenbeginn on, row by row. */
    readonly days: readonly SheetDay[];
    /** The ISO week of each row's Monday (every row holds exactly one), six numbers. */
    readonly weeks: readonly number[];
}

/**
 * The Wochentag of a calendar day.
 *
 * @param day - The day.
 * @returns 0 = Sunday … 6 = Saturday.
 */
// 1 January 1970 was a Thursday.
export const weekdayOf = (day: number): number => (((day + 4) % WEEK) + WEEK) % WEEK;

/**
 * The month a calendar day lies in.
 *
 * @param day - The day.
 * @returns The month.
 */
export function monthOf(day: number): Month {
    const date = dateOf(day);
    return date.getUTCFullYear() * 12 + date.getUTCMonth();
}

/**
 * The first day of a month.
 *
 * @param month - The month.
 * @returns Its 1st as a calendar day.
 */
export const firstDayOf = (month: Month): number => dayOfDate(Date.UTC(Math.floor(month / 12), month % 12, 1));

/**
 * The sheet of a month.
 *
 * @param month - The month.
 * @param weekStart - The Wochenbeginn (ADR-0132 no. 6), 0 = Sunday.
 * @param today - Today in the zone of the widget; none while it is not known: then no day is today.
 * @returns Its 42 days and the six weeks.
 */
export function monthModel(month: Month, weekStart: number, today?: number): MonthModel {
    const first = firstDayOf(month);
    const start = first - ((weekdayOf(first) - weekStart + WEEK) % WEEK);
    const days = Array.from({ length: ROWS * WEEK }, (_cell, index): SheetDay => {
        const day = start + index;
        const weekday = weekdayOf(day);
        return {
            day,
            date: dateOf(day).getUTCDate(),
            foreign: monthOf(day) !== month,
            weekend: weekday === 0 || weekday === 6,
            today: day === today,
        };
    });
    const weeks = Array.from({ length: ROWS }, (_row, row) => {
        const rowStart = start + row * WEEK;
        return isoWeekOf(rowStart + ((1 - weekdayOf(rowStart) + WEEK) % WEEK));
    });
    return { month, days, weeks };
}

/** What the home month of a sheet follows from. */
export interface HomeMonthSources {
    /** Today in the zone of the widget; none while it is not known. */
    readonly today?: number;
    /** A day whose month the type names as home (the pressed end in the Zeitraum's Stellfläche). */
    readonly home?: number;
    /** The day of the stored Wahl (the chosen day, a range's beginning). */
    readonly chosen?: number;
    /** Today by the device's clock and zone. */
    readonly device: number;
}

/**
 * The home month of a sheet (ADR-0135 no. 6 and its Nachträge): the month the type names, else today's; without a
 * known today the month of the Wahl, else of the device clock. A page of the sheet claims no today.
 *
 * @param sources - What it follows from.
 * @param sources.today - Today in the zone of the widget.
 * @param sources.home - A day whose month the type names as home.
 * @param sources.chosen - The day of the stored Wahl.
 * @param sources.device - Today by the device.
 * @returns The month the sheet opens on and comes back to.
 */
export const homeMonthOf = ({ today, home, chosen, device }: HomeMonthSources): Month =>
    monthOf(home ?? today ?? chosen ?? device);
