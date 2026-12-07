/**
 * The Feiertag a widget of the date-and-time family shows: today's, else the next one (ADR-0130).
 *
 * @module lib/datetime/holiday
 * @remarks
 * Like an appointment that lasts all day it lies on a calendar day, so it is one for whoever draws it. Pure.
 */
import type { AllDayAppointment } from './appointments';
import { calendarDayOf, dayOfDate } from './calendarDay';
import { isWithoutValue } from './missing';
import type { Now } from './now';

/** The three date formats of ioBroker, and ISO's: separators and digits tell them apart. */
const DATES = [
    /^(?<day>\d\d)\.(?<month>\d\d)\.(?<year>\d{4})$/,
    /^(?<month>\d\d)\/(?<day>\d\d)\/(?<year>\d{4})$/,
    /^(?<year>\d{4})([.-])(?<month>\d\d)\2(?<day>\d\d)$/,
];

/**
 * Reads the date of a holiday.
 *
 * @param value - The value of the data point.
 * @returns The calendar day; nothing if it is none.
 */
export function readHolidayDate(value: unknown): number | undefined {
    const text = typeof value === 'string' ? value.trim() : '';
    const parts = DATES.map(date => date.exec(text)?.groups).find(Boolean);
    const at = parts ? Date.parse(`${parts.year}-${parts.month}-${parts.day}`) : NaN;
    return Number.isNaN(at) ? undefined : dayOfDate(at);
}

/** What the data points of the holiday hold. */
export interface HolidayValues {
    /** The name of the next one. */
    readonly name: unknown;
    /** Its date. */
    readonly date: unknown;
    /** The name of today's. */
    readonly today: unknown;
    /** When the name of today's was written, in ms: it counts on that day alone. */
    readonly todayWritten: unknown;
}

/** The name in a data point; in some languages feiertage writes „undefined“ for one it does not have. */
const nameOf = (value: unknown): string => (typeof value === 'string' && !isWithoutValue(value) ? value.trim() : '');

/**
 * Both holidays the data points name: today's, and the next one.
 *
 * @param values - What the data points hold.
 * @param now - The time and the zone of the widget.
 * @returns Today's where it is known, then the next one where it is; each on its calendar day.
 */
export function holidaysOf(values: HolidayValues, now: Now): AllDayAppointment[] {
    const today = calendarDayOf(now.at, now.zone);
    const { todayWritten } = values;
    const isOfToday = typeof todayWritten === 'number' && calendarDayOf(todayWritten, now.zone) === today;
    const todays = isOfToday ? nameOf(values.today) : '';
    const next = { title: nameOf(values.name), day: readHolidayDate(values.date) };
    return [
        ...(todays ? [{ title: todays, firstDay: today, lastDay: today }] : []),
        ...(next.title && next.day !== undefined && next.day >= today
            ? [{ title: next.title, firstDay: next.day, lastDay: next.day }]
            : []),
    ];
}

/**
 * The holiday to show.
 *
 * @param values - What the data points hold.
 * @param now - The time and the zone of the widget.
 * @returns Today's, else the next one; nothing if neither is known.
 */
export const holidayOf = (values: HolidayValues, now: Now): AllDayAppointment | undefined => holidaysOf(values, now)[0];
