/**
 * A value read in its stored form, and when its source reports nothing (ADR-0131): the forms of a Tageszeit pattern,
 * a calendar day and a moment, shared by the types of the family that read a time from a state (ADR-0122 Nachtrag:
 * what two types use lives in the family).
 *
 * @module lib/datetime/valueForms
 * @remarks
 * The forms are the shared time-format grammar's (`lib/widgetFamily/timeFormat`, ADR-0120) plus `tag`: a number is
 * the server's midnight of a calendar day (ADR-0130). ISO text or a pattern without a time is a calendar day; a
 * pattern without a date is a time of day, never a moment on 1 January 1970. A pattern, and ISO text without an
 * offset, read on the clock of the widget's zone, which only the shown value knows. The Leer-Regel: `null`, `''`,
 * `'null'`, `'undefined'` report nothing ({@link reportsNothing}), and so does a number of zero or less in `timestamp`
 * and `tag`. Nothing is guessed: a value that does not read in its form, a form without a pattern and AM/PM read as
 * nothing. A Tageszeit (ADR-0133) reads only in a form of its own — `minuten` or a pattern of `HH`, `mm` and
 * optionally `ss` — and there 0 is midnight, not nothing. Pure.
 */
import { patternPieces, readDuration, readTimeFormat, type TimeFields } from '../widgetFamily/timeFormat';
import { dayMeantBy } from './calendarDay';

/** The texts a binding without a value reports. */
const EMPTY_TEXTS: readonly string[] = ['', 'null', 'undefined'];

/**
 * Whether a reported value says nothing.
 *
 * @param value - The reported value.
 * @returns Whether it is empty.
 */
export const reportsNothing = (value: unknown): boolean =>
    value === null || (typeof value === 'string' && EMPTY_TEXTS.includes(value.trim()));

/** What a value reads as in a form: a Bezugspunkt, or that the source reports nothing. */
export type FormReading =
    /** A moment, in ms. */
    | { readonly kind: 'moment'; readonly at: number }
    /** A calendar day, counted from 1 January 1970. */
    | { readonly kind: 'day'; readonly day: number }
    /** A time on the clock of the widget's zone: a calendar day and the time after its midnight in ms, on the clock. */
    | { readonly kind: 'clock'; readonly day: number; readonly time: number }
    /** A time of day in ms after midnight on the clock. */
    | { readonly kind: 'timeOfDay'; readonly time: number }
    /** The source reports nothing. */
    | { readonly kind: 'leer' };

/** What a value reads as in a form: none where it does not read in it. */
type Read = FormReading | undefined;

/** A value that does not read in its form. */
const NO_FIT: Read = undefined;

/** ISO text with its offset or `Z`: it names its moment itself. */
const ISO_WITH_OFFSET = /^\s*\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)\s*$/i;

/** ISO text with a fraction of a second and no offset: the text before it, and the fraction's digits. */
const ISO_FRACTION = /^(\s*\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})\.(\d+)\s*$/;

/** ISO text without an offset, as the grammar's patterns: on the clock of the widget's zone, or a date alone. */
const ISO_PATTERNS = ['YYYY-MM-DDTHH:mm:ss', 'YYYY-MM-DDTHH:mm', 'YYYY-MM-DD'];

/** A day in ms. */
const DAY = 86_400_000;

/** A minute in ms. */
const MINUTE = 60_000;

/** The calendar day of a date's fields, if they are one. */
function dayOf({ year, month, day }: TimeFields): number | undefined {
    if (year === undefined || month === undefined || day === undefined) {
        return undefined;
    }
    const midnight = Date.UTC(year, month - 1, day);
    const date = new Date(midnight);
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? midnight / DAY : undefined;
}

/** The time of day of a pattern's fields in ms after midnight on the clock, if they carry one that exists. */
function timeOf({ hour, minute = 0, second = 0 }: TimeFields): number | undefined {
    if (hour === undefined || hour > 23 || minute > 59 || second > 59) {
        return undefined;
    }
    return ((hour * 60 + minute) * 60 + second) * 1000;
}

/**
 * What the fields of a pattern read as: a date with a time is a time on the clock of the widget's zone, a date alone
 * a calendar day, a time alone a time of day. A date needs year, month and day; a time needs the hour, and seconds
 * the minutes.
 *
 * @param fields - The fields the pattern carried.
 * @returns What they read as; none where they name no date or time that exists.
 */
function readFields(fields: TimeFields): Read {
    const hasDate = fields.year !== undefined || fields.month !== undefined || fields.day !== undefined;
    const hasTime = fields.hour !== undefined || fields.minute !== undefined || fields.second !== undefined;
    const day = hasDate ? dayOf(fields) : undefined;
    const time = hasTime && (fields.second === undefined || fields.minute !== undefined) ? timeOf(fields) : undefined;
    if (hasDate && day === undefined) {
        return NO_FIT;
    }
    if (day !== undefined) {
        if (!hasTime) {
            return { kind: 'day', day };
        }
        return time === undefined ? NO_FIT : { kind: 'clock', day, time };
    }
    return time === undefined ? NO_FIT : { kind: 'timeOfDay', time };
}

/**
 * Reads ISO text. With an offset it is its moment; without one it is a time on the clock of the widget's zone, read
 * by the grammar's patterns (its `iso` would take the zone of the browser), and a date alone is a calendar day.
 *
 * @param value - The reported value.
 * @returns What it reads as; none for anything but ISO text.
 */
export function readIso(value: unknown): Read {
    if (typeof value !== 'string') {
        return NO_FIT;
    }
    if (ISO_WITH_OFFSET.test(value)) {
        const read = readTimeFormat(value, 'iso');
        return read && 'moment' in read ? { kind: 'moment', at: read.moment } : NO_FIT;
    }
    const split = ISO_FRACTION.exec(value);
    const whole = split ? split[1] : value;
    const fraction = split ? Math.floor(Number(`0.${split[2]}`) * 1000) : 0;
    for (const pattern of ISO_PATTERNS) {
        const read = readTimeFormat(whole, pattern);
        if (read && 'fields' in read) {
            const reading = readFields(read.fields);
            return reading?.kind === 'clock' ? { ...reading, time: reading.time + fraction } : reading;
        }
    }
    return NO_FIT;
}

/** The source reports nothing. */
const EMPTY: FormReading = { kind: 'leer' };

/**
 * Reads a number: `timestamp` a moment, `tag` the server's midnight of a calendar day (ADR-0130). A number of zero or
 * less reports nothing.
 *
 * @param value - The reported value.
 * @param form - `timestamp` or `tag`.
 * @returns What it reads as; none for anything but a number.
 */
function readNumber(value: unknown, form: 'timestamp' | 'tag'): Read {
    const read = readTimeFormat(value, 'timestamp');
    if (!read || !('moment' in read)) {
        return NO_FIT;
    }
    if (read.moment <= 0) {
        return EMPTY;
    }
    return form === 'tag' ? { kind: 'day', day: dayMeantBy(read.moment) } : { kind: 'moment', at: read.moment };
}

/** The forms with a name of their own; any other is a pattern. */
const NAMED_FORMS: readonly string[] = ['timestamp', 'tag', 'iso'];

/**
 * Whether this version knows a stored form: one of its named forms, or a pattern with at least one token. A form
 * of a later version (`unix`, say) is neither, and is named as such, not as a value that does not fit it.
 *
 * @param form - The stored form.
 * @returns Whether it does.
 */
export const isKnownForm = (form: string): boolean =>
    NAMED_FORMS.includes(form) || patternPieces(form).some(piece => 'token' in piece);

/** What a Tageszeit reads as: a time of day, or that the source reports nothing. */
export type TimeOfDayReading = Extract<FormReading, { kind: 'timeOfDay' | 'leer' }>;

/** The tokens of a Tageszeit pattern: `HH` and `mm` it must have, `ss` it may. */
const TIME_OF_DAY_TOKENS: readonly string[] = ['HH', 'mm', 'ss'];

/**
 * Whether a stored form is one of a Tageszeit (ADR-0133): `minuten`, or a pattern with `HH` and `mm`, optionally
 * `ss`, and no date token.
 *
 * @param form - The stored form.
 * @returns Whether it is.
 */
export function isTimeOfDayForm(form: string): boolean {
    if (form === 'minuten') {
        return true;
    }
    const tokens = patternPieces(form).flatMap(piece => ('token' in piece ? [piece.token as string] : []));
    return tokens.includes('HH') && tokens.includes('mm') && tokens.every(token => TIME_OF_DAY_TOKENS.includes(token));
}

/**
 * Reads a Tageszeit in its stored form (ADR-0133): as the Zeitpunkte read a pattern, and `minuten` as a whole number
 * from 0 to 1439, also as text. 0 is midnight; only the Leer-Regel's values report nothing.
 *
 * @param value - The reported value.
 * @param form - The stored form.
 * @returns What it reads as; none where it does not read in it or the form is no Tageszeit form.
 */
export function readTimeOfDay(value: unknown, form: string): TimeOfDayReading | undefined {
    if (!isTimeOfDayForm(form)) {
        return undefined;
    }
    if (reportsNothing(value)) {
        return { kind: 'leer' };
    }
    if (form === 'minuten') {
        const time = readDuration(value, 'min');
        return time !== undefined && Number.isInteger(time / MINUTE) && time >= 0 && time < DAY
            ? { kind: 'timeOfDay', time }
            : undefined;
    }
    const read = readInForm(value, form);
    return read?.kind === 'timeOfDay' ? read : undefined;
}

/**
 * Reads a value in a form that is set.
 *
 * @param value - The reported value, one that reports something.
 * @param form - The form.
 * @returns What it reads as; none where it does not read in it.
 */
export function readInForm(value: unknown, form: string): Read {
    if (form === 'timestamp' || form === 'tag') {
        return readNumber(value, form);
    }
    if (form === 'iso') {
        return readIso(value);
    }
    const read = readTimeFormat(value, form);
    return read && 'fields' in read ? readFields(read.fields) : NO_FIT;
}
