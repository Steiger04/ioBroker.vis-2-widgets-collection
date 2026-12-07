/**
 * The Unterzeile of a Zeitpunkte row: its Bezugspunkt as an absolute moment, by the Stundenformat (ADR-0129), never by
 * the widget's Datumsformat.
 *
 * @module DateTimePointsCollectionWidget/pointSublineText
 * @remarks
 * Today only the time, else a short date and the time, in another year the short form with the year; a calendar day
 * only its date. A Restdauer names its end, „seit …“ the moment of the change: what the entry reads. The date and the
 * time come from `Intl.DateTimeFormat` in one format, so each language joins them its own way. Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { DAY } from '../lib/datetime/durations';
import { formatterOf } from '../lib/datetime/formatters';
import type { Now } from '../lib/datetime/now';
import { has12Hours } from '../lib/datetime/timeOfDay';
import { referenceOf, type Reference } from './pointReference';

/** A short date within the year of today. */
const THIS_YEAR: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };

/** A short date in another year. */
const OTHER_YEAR: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

/**
 * The time of day in the Stundenformat: 24 hours with two digits, 12 hours without a leading zero.
 *
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @returns The options of the format.
 */
function hourOptions(lang: string, hours: unknown): Intl.DateTimeFormatOptions {
    const twelve = has12Hours({ lang, hours });
    return { hour: twelve ? 'numeric' : '2-digit', hourCycle: twelve ? 'h12' : 'h23', minute: '2-digit' };
}

/** The year of a calendar day. */
const yearOf = (day: number): number => new Date(day * DAY).getUTCFullYear();

/**
 * The Unterzeile of an entry at a „now“.
 *
 * @param reference - What the entry reads.
 * @param now - The widget's „now“ at the start of its minute, in its zone.
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @returns The text.
 */
export function sublineText(reference: Reference, now: Now, lang: string, hours: unknown): string {
    const counted = referenceOf(reference, now);
    const today = calendarDayOf(now.at, now.zone);
    if ('day' in counted) {
        const date = yearOf(counted.day) === yearOf(today) ? THIS_YEAR : OTHER_YEAR;
        return formatterOf(lang, { ...date, timeZone: 'UTC' }).format(counted.day * DAY);
    }
    const day = calendarDayOf(counted.at, now.zone);
    const date = day === today ? {} : yearOf(day) === yearOf(today) ? THIS_YEAR : OTHER_YEAR;
    return formatterOf(lang, { ...date, ...hourOptions(lang, hours), timeZone: now.zone }).format(counted.at);
}
