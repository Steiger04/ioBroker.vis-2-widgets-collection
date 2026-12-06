/**
 * The Bezugspunkt of an entry where it is shown: a moment or a calendar day, once the widget's „now“ and zone are
 * known (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointReference
 * @remarks
 * A time on the clock of the widget's zone becomes the moment that clock shows it. Where the clocks skip it, it is
 * the moment as far after the gap as it lies in it (02:30 on the day the clocks spring forward is 03:30); where they
 * show it twice, the earlier one. A time of day is its next occurrence: today while it is not past, else tomorrow.
 * Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { formatterOf } from '../lib/datetime/formatters';
import type { Now } from '../lib/datetime/now';
import type { PointReading } from './pointReading';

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

/** What an entry reads that has a Bezugspunkt. */
export type Reference = Extract<PointReading, { readonly kind: 'moment' | 'day' | 'clock' | 'timeOfDay' }>;

/** A Bezugspunkt as it is counted: a moment in ms, or a calendar day. */
export type Bezugspunkt = { readonly at: number } | { readonly day: number };

/**
 * Whether an entry has a Bezugspunkt.
 *
 * @param reading - What it reads.
 * @returns Whether it has one.
 */
export const hasReference = (reading: PointReading): reading is Reference =>
    reading.kind === 'moment' || reading.kind === 'day' || reading.kind === 'clock' || reading.kind === 'timeOfDay';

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
function nextOccurrence(time: number, now: Now): number {
    const today = calendarDayOf(now.at, now.zone);
    const todays = momentOnClock(today * DAY + time, now.zone);
    return todays >= now.at ? todays : momentOnClock((today + 1) * DAY + time, now.zone);
}

/**
 * The Bezugspunkt of an entry at a „now“.
 *
 * @param reference - What the entry reads.
 * @param now - The widget's „now“ and zone.
 * @returns The Bezugspunkt.
 */
export function referenceOf(reference: Reference, now: Now): Bezugspunkt {
    switch (reference.kind) {
        case 'moment':
            return { at: reference.at };
        case 'day':
            return { day: reference.day };
        case 'clock':
            return { at: momentOnClock(reference.day * DAY + reference.time, now.zone) };
        case 'timeOfDay':
            return { at: nextOccurrence(reference.time, now) };
    }
}
