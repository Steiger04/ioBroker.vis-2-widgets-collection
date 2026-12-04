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
    /** Whether the seconds are written as well. */
    readonly seconds?: boolean;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The formatter of a format: making one costs far more than using it, and a clock uses it every second. */
function formatterOf({ lang, hours, zone, seconds }: TimeOfDayFormat): Intl.DateTimeFormat {
    const with12Hours = hours === 'h12' || (hours !== 'h24' && LANGUAGES_WITH_12_HOURS.has(lang));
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
