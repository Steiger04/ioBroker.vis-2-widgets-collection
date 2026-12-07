/**
 * The value of an entry with the Deutung `zeitpunkt`, read in its stored form (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/momentForms
 * @remarks
 * The forms are the shared time-format grammar's (`lib/widgetFamily/timeFormat`, ADR-0120) plus `tag`: a number is
 * the server's midnight of a calendar day (ADR-0130). ISO text or a pattern without a time is a calendar day; a
 * pattern without a date is a time of day, never a moment on 1 January 1970. A pattern, and ISO text without an
 * offset, read on the clock of the widget's zone, which only the shown value knows. `null`, `''`, `'null'`,
 * `'undefined'` and a number of zero or less report nothing. From the comment the entry reads `c` instead of `val`,
 * always as ISO: a comment that is missing or no ISO text leaves it unreadable. Nothing is guessed: a value that does
 * not read in its form, a form without a pattern and AM/PM leave the entry unreadable. Pure.
 */
import { dayMeantBy } from '../lib/datetime/calendarDay';
import type { PointEntry } from '../lib/datetime/pointsFields';
import { patternPieces, readTimeFormat, type TimeFields } from '../lib/widgetFamily/timeFormat';
import { reportsNothing } from './emptyValue';
import { unreadable, type PointReading, type PointState } from './pointReading';

/** What a value reads as in a form: none where it does not read in it. */
type Read = PointReading | undefined;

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
function readIso(value: unknown): Read {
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
const EMPTY: PointReading = { kind: 'leer' };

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
const isKnownForm = (form: string): boolean =>
    NAMED_FORMS.includes(form) || patternPieces(form).some(piece => 'token' in piece);

/**
 * The Bezugspunkt of an entry with the Deutung `zeitpunkt`.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @returns The Bezugspunkt, that the source reports nothing, or that the entry is unreadable.
 */
export function readMoment(entry: PointEntry, state: PointState): PointReading {
    if (entry.ausKommentar === true) {
        return readIso(state.c) ?? unreadable({ cause: 'kommentar' });
    }
    const { form } = entry;
    if (!form) {
        return unreadable({ cause: 'ohneForm' });
    }
    if (!isKnownForm(form)) {
        return unreadable({ cause: 'unbekannt', setting: form });
    }
    if (reportsNothing(state.val)) {
        return EMPTY;
    }
    return readInForm(state.val, form) ?? unreadable({ cause: 'form', value: state.val, form });
}

/**
 * Reads a value in a form that is set.
 *
 * @param value - The reported value, one that reports something.
 * @param form - The form.
 * @returns What it reads as; none where it does not read in it.
 */
function readInForm(value: unknown, form: string): Read {
    if (form === 'timestamp' || form === 'tag') {
        return readNumber(value, form);
    }
    if (form === 'iso') {
        return readIso(value);
    }
    const read = readTimeFormat(value, form);
    return read && 'fields' in read ? readFields(read.fields) : NO_FIT;
}
