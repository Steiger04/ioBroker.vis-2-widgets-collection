/**
 * How the date-and-time family writes a time of day (ADR-0129): every one in a widget by the same
 * Stundenformat, in the widget's zone.
 *
 * @module lib/datetime/timeOfDay
 * @remarks
 * 24 hours always have two digits („00:05“), 12 hours no leading zero („9:05 PM“); the text and the
 * place of AM and PM are the language's. The region of the device does not count. Pure.
 */

/** The languages in which `sprache` means 12 hours. */
const LANGUAGES_WITH_12_HOURS: ReadonlySet<string> = new Set(['en']);

/** How a time of day is written. */
export interface TimeOfDayFormat {
    /** The language of the widget. */
    readonly lang: string;
    /** The stored `stundenformat`; what is neither `h24` nor `h12` follows the language. */
    readonly hours: unknown;
    /** The IANA name of the zone. */
    readonly zone: string;
}

/**
 * Whether a format writes 12 hours, with AM and PM.
 *
 * @param format - How the time is written.
 * @param format.lang - The language.
 * @param format.hours - The stored `stundenformat`.
 * @returns Whether it does.
 */
export const has12Hours = ({ lang, hours }: Omit<TimeOfDayFormat, 'zone'>): boolean =>
    hours === 'h12' || (hours !== 'h24' && LANGUAGES_WITH_12_HOURS.has(lang));

/** A time of day in parts. */
export interface TimeOfDayParts {
    /** Hours and minutes: „14:05“. */
    readonly time: string;
    /** The seconds in two digits. */
    readonly seconds: string;
    /** AM or PM as the language writes it; none with 24 hours. */
    readonly period?: string;
    /** Whether the language puts it before the time. */
    readonly periodFirst?: true;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The formatter of a format: making one costs far more than using it, and a clock uses it every second. */
function formatterOf(format: TimeOfDayFormat, seconds = false): Intl.DateTimeFormat {
    const { lang, zone } = format;
    const with12Hours = has12Hours(format);
    const key = [lang, with12Hours, zone, seconds].join('|');
    let formatter = formatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(lang, {
            hour: with12Hours ? 'numeric' : '2-digit',
            hourCycle: with12Hours ? 'h12' : 'h23',
            minute: '2-digit',
            ...(seconds && { second: '2-digit' }),
            timeZone: zone,
        });
        formatters.set(key, formatter);
    }
    return formatter;
}

/**
 * Writes a time of day.
 *
 * @param at - The time in ms.
 * @param format - How it is written.
 * @returns The text, e.g. „14:05“ or „2:05 PM“.
 */
export const formatTimeOfDay = (at: number, format: TimeOfDayFormat): string => formatterOf(format).format(at);

/** A morning and an evening with two digits each. */
const LONGEST = [Date.UTC(2026, 0, 1, 10), Date.UTC(2026, 0, 1, 22)];

/**
 * The longest times of day, for whoever measures their width in digits of one width.
 *
 * @param format - How they are written.
 * @returns One before noon and one after it.
 */
export const longestTimes = (format: Omit<TimeOfDayFormat, 'zone'>): string[] =>
    LONGEST.map(at => formatTimeOfDay(at, { ...format, zone: 'UTC' }));

/**
 * Writes a time of day in parts, for a clock that draws each in its own size.
 *
 * @param at - The time in ms.
 * @param format - How it is written.
 * @returns The parts.
 */
export function timeOfDayParts(at: number, format: TimeOfDayFormat): TimeOfDayParts {
    const parts = formatterOf(format, true).formatToParts(at);
    const indexOf = (type: Intl.DateTimeFormatPartTypes): number => parts.findIndex(part => part.type === type);
    const textOf = (from: number, to = from): string =>
        parts
            .slice(from, to + 1)
            .map(part => part.value)
            .join('');
    const hour = indexOf('hour');
    const period = indexOf('dayPeriod');
    return {
        time: textOf(hour, indexOf('minute')),
        seconds: textOf(indexOf('second')),
        ...(period >= 0 && { period: textOf(period) }),
        ...(period >= 0 && period < hour && { periodFirst: true }),
    };
}
