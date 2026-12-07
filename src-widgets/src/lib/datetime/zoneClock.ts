/**
 * The clock of a zone: the moment it shows a time, and the next occurrence of a time of day (ADR-0131, ADR-0129).
 * Shared by the types of the family that count towards a time on the clock (ADR-0122 Nachtrag: what two types use
 * lives in the family).
 *
 * @module lib/datetime/zoneClock
 * @remarks
 * A time on the clock of a zone becomes the moment that clock shows it. Where the clocks skip it, it is the moment as
 * far after the gap as it lies in it (02:30 on the day the clocks spring forward is 03:30); where they show it twice,
 * the earlier one. A time of day is its next occurrence: today while it is not past, else tomorrow. Pure.
 */
import { calendarDayOf } from './calendarDay';
import { formatterOf } from './formatters';
import type { Now } from './now';

/** A day in ms. */
const DAY = 86_400_000;

/** The fields of a clock, as numbers. */
const CLOCK_FIELDS: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
};

/**
 * What the clock of a zone shows at a moment, as the ms of the same date and time in UTC.
 *
 * @param at - The moment in ms.
 * @param zone - The IANA name of the zone.
 * @returns The time on the clock.
 */
function clockAt(at: number, zone: string): number {
    const shown = Object.fromEntries(
        formatterOf('en', { ...CLOCK_FIELDS, timeZone: zone })
            .formatToParts(at)
            .map(({ type, value }) => [type, Number(value)]),
    );
    const clock = new Date(0);
    clock.setUTCFullYear(shown.year, shown.month - 1, shown.day);
    return clock.setUTCHours(shown.hour, shown.minute, shown.second, ((at % 1000) + 1000) % 1000);
}

/**
 * The moment the clock of a zone shows a time.
 *
 * @param clock - The time on the clock, as the ms of the same date and time in UTC.
 * @param zone - The IANA name of the zone.
 * @returns The moment in ms.
 */
export function momentOnClock(clock: number, zone: string): number {
    const before = clock - (clockAt(clock - DAY, zone) - (clock - DAY));
    const after = clock - (clockAt(clock + DAY, zone) - (clock + DAY));
    const shows = [before, after].filter(moment => clockAt(moment, zone) === clock);
    // None: the clocks skip it, and the offset before the gap carries it past it.
    return shows.length ? Math.min(...shows) : before;
}

/**
 * The next occurrence of a time of day: today while it is not past, else tomorrow.
 *
 * @param time - The time of day in ms after midnight on the clock.
 * @param now - The widget's „now“ and zone.
 * @returns The moment in ms.
 */
export function nextOccurrence(time: number, now: Now): number {
    const today = calendarDayOf(now.at, now.zone);
    const todays = momentOnClock(today * DAY + time, now.zone);
    return todays >= now.at ? todays : momentOnClock((today + 1) * DAY + time, now.zone);
}
