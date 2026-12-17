/**
 * The clock of a zone: the moment it shows a time, and the next occurrence of a time of day (ADR-0131, ADR-0129).
 * Shared by the types of the family that count towards a time on the clock (ADR-0122 Nachtrag: what two types use
 * lives in the family).
 *
 * @module widgets/families/datetime/shared/zoneClock
 * @remarks
 * A time on the clock of a zone becomes the moment that clock shows it. Where the clocks skip it, it is the moment as
 * far after the gap as it lies in it (02:30 on the day the clocks spring forward is 03:30); where they show it twice,
 * the earlier one. A time of day is its next occurrence: today while it is not past, else the next of its Wochentage
 * (ADR-0132), counted by the calendar day in the zone; without Wochentage tomorrow. Pure.
 */
import { calendarDayOf } from './calendarDay';
import { formatterOf } from '@/widgets/families/shared/formatters';
import type { Now } from '@/widgets/families/shared/now';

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
export function clockAt(at: number, zone: string): number {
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

/** Every Wochentag, 0 = Sunday: a time of day without Wochentage recurs daily. */
const DAILY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** The Wochentag of a calendar day, 0 = Sunday: 1 January 1970 was a Thursday. */
const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/**
 * The next occurrence of a time of day: today while it is not past, else the next of its Wochentage (ADR-0132 no. 5),
 * at most seven days on. The Wochentag is the calendar day in the widget's zone. Without Wochentage it recurs daily:
 * today, else tomorrow.
 *
 * @param time - The time of day in ms after midnight on the clock.
 * @param now - The widget's „now“ and zone.
 * @returns The moment in ms: without Wochentage it recurs daily.
 */
export function nextOccurrence(time: number, now: Now): number;
/**
 * The next occurrence of a time of day on its Wochentage.
 *
 * @param time - The time of day in ms after midnight on the clock.
 * @param now - The widget's „now“ and zone.
 * @param days - Its Wochentage, 0 = Sunday; none: every day. An empty list is no day.
 * @returns The moment in ms; none on no day.
 */
export function nextOccurrence(time: number, now: Now, days: readonly number[] | undefined): number | undefined;
export function nextOccurrence(time: number, now: Now, days: readonly number[] = DAILY): number | undefined {
    const today = calendarDayOf(now.at, now.zone);
    for (let day = today; day <= today + 7; day++) {
        if (days.includes(weekdayOf(day))) {
            const moment = momentOnClock(day * DAY + time, now.zone);
            if (moment >= now.at) {
                return moment;
            }
        }
    }
    return undefined;
}
