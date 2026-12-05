/**
 * Calendar days: which one a time lies on in a zone, and when it starts there.
 *
 * @module lib/datetime/calendarDay
 * @remarks
 * A day is counted from 1 January 1970, so days compare, and differ, as numbers; `new Date(day * 86_400_000)`
 * has its date in the UTC fields. It lasts from its start to the next one's: on the days the clocks change
 * 23 or 25 hours. Pure.
 */

const MINUTE = 60_000;
const MINUTES_OF_DAY = 24 * 60;

/** No zone is further from UTC, in minutes. */
const FURTHEST = 15 * 60;

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * The calendar day of a time.
 *
 * @param at - The time in ms.
 * @param zone - The IANA name of the zone.
 * @returns The day.
 */
export function calendarDayOf(at: number, zone: string): number {
    let formatter = formatters.get(zone);
    if (!formatter) {
        // Swedish writes a date as ISO does.
        formatter = new Intl.DateTimeFormat('sv', { dateStyle: 'short', timeZone: zone });
        formatters.set(zone, formatter);
    }
    return Date.parse(formatter.format(at)) / (MINUTES_OF_DAY * MINUTE);
}

/**
 * When a calendar day starts: at midnight, or right after it where the clocks skip it.
 *
 * @param day - The day.
 * @param zone - The IANA name of the zone.
 * @returns The time in ms.
 */
export function startOfDay(day: number, zone: string): number {
    let before = day * MINUTES_OF_DAY - FURTHEST;
    let start = day * MINUTES_OF_DAY + FURTHEST;
    while (start - before > 1) {
        const middle = Math.floor((before + start) / 2);
        if (calendarDayOf(middle * MINUTE, zone) < day) {
            before = middle;
        } else {
            start = middle;
        }
    }
    return start * MINUTE;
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
    const newYear = Date.UTC(new Date(thursday * MINUTES_OF_DAY * MINUTE).getUTCFullYear(), 0);
    return Math.floor((thursday - newYear / (MINUTES_OF_DAY * MINUTE)) / 7) + 1;
}
