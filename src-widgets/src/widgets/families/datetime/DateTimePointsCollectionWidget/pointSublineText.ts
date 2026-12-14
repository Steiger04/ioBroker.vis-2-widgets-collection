/**
 * The Unterzeile of a Zeitpunkte row: its Bezugspunkt as an absolute moment, by the Stundenformat (ADR-0129), never by
 * the widget's Datumsformat.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointSublineText
 * @remarks
 * Today only the time, else a short date and the time, in another year the short form with the year; a calendar day
 * only its date. A Restdauer names its end, „seit …“ the moment of the change: what the entry reads. The date and the
 * time come from `Intl.DateTimeFormat` in one format, so each language joins them its own way.
 *
 * Read aloud ({@link spokenSublineText}) it is written out: today „heute, 15:12“, else weekday and month in full
 * („Mittwoch, 9. Dezember, 15:12“), in another year as it stands with the month in full and the year. Date and time
 * are joined by a comma there, as the Zeitangabe of an appointment is read. Pure, but for the catalog.
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { todayWord } from './distance';
import { DAY } from '@/widgets/families/datetime/shared/durations';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { has12Hours } from '@/widgets/families/datetime/shared/timeOfDay';
import { spokenUntil } from '@/widgets/families/datetime/shared/whenText';
import { translate } from '@/core/util/translate';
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

/** A date within the year of today, written out. */
const SPOKEN_THIS_YEAR: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };

/** A date in another year, written out. */
const SPOKEN_OTHER_YEAR: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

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

/**
 * The Unterzeile of an entry at a „now“ as a screen reader reads it.
 *
 * @param reference - What the entry reads.
 * @param now - The widget's „now“ at the start of its minute, in its zone.
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @returns The text.
 */
export function spokenSublineText(reference: Reference, now: Now, lang: string, hours: unknown): string {
    const counted = referenceOf(reference, now);
    const today = calendarDayOf(now.at, now.zone);
    const dateOf = (day: number, at: number, zone: string): string =>
        formatterOf(lang, {
            ...(yearOf(day) === yearOf(today) ? SPOKEN_THIS_YEAR : SPOKEN_OTHER_YEAR),
            timeZone: zone,
        }).format(at);
    if ('day' in counted) {
        return dateOf(counted.day, counted.day * DAY, 'UTC');
    }
    const day = calendarDayOf(counted.at, now.zone);
    const time = formatterOf(lang, { ...hourOptions(lang, hours), timeZone: now.zone }).format(counted.at);
    return [day === today ? todayWord(lang) : dateOf(day, counted.at, now.zone), time].join(', ');
}

/**
 * The Unterzeile of a running Termin: until when it lasts („bis 15:30“, „bis Sa., 19. Dez.“).
 *
 * @param end - Its end: the moment, or its last day.
 * @param now - The widget's „now“ at the start of its minute, in its zone.
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @returns The text.
 */
export const untilText = (end: Reference, now: Now, lang: string, hours: unknown): string =>
    translate('datetime_bis', sublineText(end, now, lang, hours));

/**
 * The Unterzeile of a running Termin as a screen reader reads it: its day without the weekday, which some languages
 * would put in another case after „bis“ (`widgets/families/datetime/shared/whenText`).
 *
 * @param end - Its end: the moment, or its last day.
 * @param now - The widget's „now“ at the start of its minute, in its zone.
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @returns The text.
 */
export function spokenUntilText(end: Reference, now: Now, lang: string, hours: unknown): string {
    const counted = referenceOf(end, now);
    if ('day' in counted) {
        return spokenUntil(counted.day, lang);
    }
    const time = formatterOf(lang, { ...hourOptions(lang, hours), timeZone: now.zone }).format(counted.at);
    const day = calendarDayOf(counted.at, now.zone);
    return day === calendarDayOf(now.at, now.zone)
        ? translate('datetime_bis', time)
        : [spokenUntil(day, lang), time].join(', ');
}

/** A day in each month for every weekday (22 to 28), late in the day: two digits wherever a language writes digits. */
const WIDEST_DAYS = Array.from({ length: 12 }, (_month, month) =>
    Array.from({ length: 7 }, (_day, day) => Date.UTC(2026, month, 22 + day, 22, 58)),
).flat();

/** The 28th of each month in another year. */
const OTHER_YEAR_DAYS = Array.from({ length: 12 }, (_month, month) => Date.UTC(2027, month, 28, 22, 58));

/**
 * The widest Unterzeilen of a language, for the plan to count: every weekday in every month with the time, and every
 * month in another year — the time by the Stundenformat.
 *
 * @param lang - The language.
 * @param hours - The stored `stundenformat`.
 * @param until - Whether an entry may name the end of a running Termin.
 * @returns The texts.
 */
export function widestSublines(lang: string, hours: unknown, until = false): string[] {
    const time = hourOptions(lang, hours);
    const thisYear = formatterOf(lang, { ...THIS_YEAR, ...time, timeZone: 'UTC' });
    const otherYear = formatterOf(lang, { ...OTHER_YEAR, ...time, timeZone: 'UTC' });
    const dates = [...WIDEST_DAYS.map(at => thisYear.format(at)), ...OTHER_YEAR_DAYS.map(at => otherYear.format(at))];
    return until ? dates.map(date => translate('datetime_bis', date)) : dates;
}
