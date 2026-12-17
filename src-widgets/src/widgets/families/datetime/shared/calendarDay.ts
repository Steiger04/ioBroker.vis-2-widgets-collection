/**
 * Calendar days: which one a time lies on in a zone, and when it starts there.
 *
 * @module widgets/families/datetime/shared/calendarDay
 * @remarks
 * A day is counted from 1 January 1970, so days compare, and differ, as numbers. It lasts from its start to the next
 * one's: on the days the clocks change 23 or 25 hours. Pure.
 */
import { DAY, HOUR, MINUTE } from '@/widgets/families/shared/durations';
import { formatterOf } from '@/widgets/families/shared/formatters';

/** No zone is further from UTC, in ms. */
const FURTHEST = 15 * HOUR;

/**
 * The date of a calendar day.
 *
 * @param day - The day.
 * @returns Its date, in the UTC fields alone.
 */
export const dateOf = (day: number): Date => new Date(day * DAY);

/**
 * The formatter of a whole date, with weekday and year, in UTC.
 *
 * @param lang - The language.
 * @returns The formatter.
 */
export const wholeDateFormatOf = (lang: string): Intl.DateTimeFormat =>
    formatterOf(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * A calendar day as a screen reader reads it: its whole date, with weekday and year (ADR-0143 Nr. 8).
 *
 * @param day - The day.
 * @param lang - The language.
 * @returns The text, e.g. „Mittwoch, 9. Dezember 2026“.
 */
export const wholeDateText = (day: number, lang: string): string => wholeDateFormatOf(lang).format(dateOf(day));

/**
 * The calendar day of a date.
 *
 * @param midnight - The midnight it starts with in UTC, in ms.
 * @returns The day.
 */
export const dayOfDate = (midnight: number): number => midnight / DAY;

/**
 * The calendar day a server meant by writing its midnight, as ical does for an all-day Termin or trashschedule for
 * a collection day (ADR-0130). The day follows from the value alone: after 10:00 UTC it is the next UTC day, else
 * the same. Right for servers from UTC−10 to UTC+13:45. Never turn this into a conversion to the zone of the
 * device or the widget: the day would move as soon as the zones differ.
 *
 * @param midnight - The time the server wrote, in ms.
 * @returns The day.
 */
export const dayMeantBy = (midnight: number): number =>
    Math.floor(midnight / DAY) + (midnight % DAY > 10 * HOUR ? 1 : 0);

/**
 * The calendar day of a time.
 *
 * @param at - The time in ms.
 * @param zone - The IANA name of the zone.
 * @returns The day.
 */
export const calendarDayOf = (at: number, zone: string): number =>
    // Swedish writes a date as ISO does.
    dayOfDate(Date.parse(formatterOf('sv', { dateStyle: 'short', timeZone: zone }).format(at)));

/**
 * When a calendar day starts: at midnight, or right after it where the clocks skip it.
 *
 * @param day - The day.
 * @param zone - The IANA name of the zone.
 * @returns The time in ms.
 */
export function startOfDay(day: number, zone: string): number {
    let before = day * DAY - FURTHEST;
    let start = day * DAY + FURTHEST;
    while (start - before > MINUTE) {
        const middle = before + Math.floor((start - before) / MINUTE / 2) * MINUTE;
        if (calendarDayOf(middle, zone) < day) {
            before = middle;
        } else {
            start = middle;
        }
    }
    return start;
}

/** The calendar day a time lies on. */
export interface DaySpan {
    /** When it starts, in ms. */
    readonly from: number;
    /** When it ends. */
    readonly to: number;
    /** The part of it that has passed by then, 0..1. */
    readonly passed: number;
}

/**
 * The calendar day a time lies on, from its start to its end.
 *
 * @param now - The time.
 * @param now.at - The time in ms.
 * @param now.zone - The IANA name of the zone.
 * @returns The day.
 */
export function daySpanOf({ at, zone }: { readonly at: number; readonly zone: string }): DaySpan {
    const day = calendarDayOf(at, zone);
    const from = startOfDay(day, zone);
    const to = startOfDay(day + 1, zone);
    return { from, to, passed: (at - from) / (to - from) };
}

/**
 * The calendar week, as ISO counts: from Monday to Sunday, and of the year its Thursday lies in.
 *
 * @param day - The day.
 * @returns The week, 1 to 53.
 */
export function isoWeekOf(day: number): number {
    // 1 January 1970 was a Thursday.
    const thursday = 7 * Math.round(day / 7);
    const newYear = dayOfDate(Date.UTC(dateOf(thursday).getUTCFullYear(), 0));
    return Math.floor((thursday - newYear) / 7) + 1;
}
