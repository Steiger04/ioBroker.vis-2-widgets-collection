/**
 * A value read in its stored form, and when its source reports nothing (ADR-0131): the forms of a Tageszeit pattern,
 * a calendar day and a moment, shared by the types of the family that read a time from a state (ADR-0122 Nachtrag:
 * what two types use lives in the family).
 *
 * @module widgets/families/datetime/shared/valueForms
 * @remarks
 * The forms are the shared time-format grammar's (`widgets/families/shared/timeFormat`, ADR-0120) plus `tag`: a number is the
 * server's midnight of a calendar day (ADR-0130). ISO text or a pattern without a time is a calendar day; a pattern
 * without a date is a time of day, never a moment on 1 January 1970. A pattern, and ISO text without an offset, read on
 * the clock of the widget's zone, which only the shown value knows. The Leer-Regel: `null`, `''`, `'null'`,
 * `'undefined'` and a placeholder text such as `--:--` report nothing ({@link reportsNothing}), and so does a number of
 * zero or less in `timestamp` and `tag`. Nothing is guessed: a value that does not read in its form, a form without a
 * pattern and AM/PM read as nothing here (the Zeitpunkte, which never write, add AM and PM themselves). A Tageszeit
 * (ADR-0133) reads only in a form of its own — `minuten` or a pattern of `HH`, `mm` and optionally `ss` — and there 0
 * is midnight, not nothing. A Kalendertag (ADR-0137) reads only in `tag` or a pattern of the date alone, a Zeitpunkt
 * only in `timestamp`, `iso` or a pattern of date and time, and Aktiv (ADR-0136) only as a truth value or its text.
 * Pure.
 */
import { patternPieces, readDuration, readTimeFormat, type TimeFields } from '@/widgets/families/shared/timeFormat';
import { dayMeantBy } from './calendarDay';
import { momentOnClock } from './zoneClock';

/** The texts a binding without a value reports. */
const EMPTY_TEXTS: readonly string[] = ['', 'null', 'undefined'];

/**
 * A placeholder text (ADR-0131 Nachtrag 2026-12-11): only dashes, colons, dots, slashes and spaces, with at least one
 * dash — `--:--` where a source has no event that day. No digit, no letter, no bracket: `[]` stays no day.
 */
const PLACEHOLDER = /^[-–—:./\s]*[-–—][-–—:./\s]*$/;

/**
 * Whether a reported value says nothing: `null`, the empty texts and a placeholder text, each trimmed.
 *
 * @param value - The reported value.
 * @returns Whether it is empty.
 */
export const reportsNothing = (value: unknown): boolean =>
    value === null ||
    (typeof value === 'string' && (EMPTY_TEXTS.includes(value.trim()) || PLACEHOLDER.test(value.trim())));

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
const EMPTY = { kind: 'leer' } as const satisfies FormReading;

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

/** What a Kalendertag reads as: a calendar day, or that the source reports nothing. */
export type CalendarDayReading = Extract<FormReading, { kind: 'day' | 'leer' }>;

/** The tokens of a Kalendertag pattern: all three it must have, no other. */
const CALENDAR_DAY_TOKENS: readonly string[] = ['YYYY', 'MM', 'DD'];

/** The tokens of a pattern, in order. */
const tokensOf = (form: string): string[] =>
    patternPieces(form).flatMap(piece => ('token' in piece ? [piece.token as string] : []));

/**
 * Whether a stored form is one of a Kalendertag (ADR-0137): `tag`, or a pattern with `YYYY`, `MM` and `DD` and no
 * time token.
 *
 * @param form - The stored form.
 * @returns Whether it is.
 */
export function isCalendarDayForm(form: string): boolean {
    if (form === 'tag') {
        return true;
    }
    const tokens = tokensOf(form);
    return (
        CALENDAR_DAY_TOKENS.every(token => tokens.includes(token)) &&
        tokens.every(token => CALENDAR_DAY_TOKENS.includes(token))
    );
}

/**
 * Reads a Kalendertag in its stored form (ADR-0137): a pattern as the Zeitpunkte read a calendar day, `tag` by the
 * 10:00-UTC rule (ADR-0130). The Leer-Regel's values and a `tag` of zero or less report nothing.
 *
 * @param value - The reported value.
 * @param form - The stored form.
 * @returns What it reads as; none where it does not read in it or the form is no Kalendertag form.
 */
export function readCalendarDay(value: unknown, form: string): CalendarDayReading | undefined {
    if (!isCalendarDayForm(form)) {
        return undefined;
    }
    if (reportsNothing(value)) {
        return EMPTY;
    }
    const read = readInForm(value, form);
    return read?.kind === 'day' || read?.kind === 'leer' ? read : undefined;
}

/** What a Zeitpunkt reads as: a moment, or that the source reports nothing. */
export type MomentReading = Extract<FormReading, { kind: 'moment' | 'leer' }>;

/** The tokens of a Zeitpunkt pattern: date and time it must have, `ss` it may. */
const MOMENT_TOKENS: readonly string[] = ['YYYY', 'MM', 'DD', 'HH', 'mm'];

/**
 * Whether a stored form is one of a Zeitpunkt (ADR-0137, ADR-0120): `timestamp`, `iso`, or a pattern with
 * `YYYY`, `MM`, `DD`, `HH` and `mm`, optionally `ss`.
 *
 * @param form - The stored form.
 * @returns Whether it is.
 */
export function isMomentForm(form: string): boolean {
    if (form === 'timestamp' || form === 'iso') {
        return true;
    }
    const tokens = tokensOf(form);
    return (
        MOMENT_TOKENS.every(token => tokens.includes(token)) &&
        tokens.every(token => [...MOMENT_TOKENS, 'ss'].includes(token))
    );
}

/** A day in ms, for a time on the clock. */
const DAY_MS = 86_400_000;

/**
 * Reads a Zeitpunkt in its stored form (ADR-0137, as the Zeitpunkte read one, ADR-0131): `timestamp` and ISO text
 * with an offset name their moment; a pattern and ISO text without one read on the clock of the widget's zone. The
 * Leer-Regel's values and a `timestamp` of zero or less report nothing.
 *
 * @param value - The reported value.
 * @param form - The stored form.
 * @param zone - The IANA name of the widget's zone; none while it is not known.
 * @returns What it reads as; none where it does not read in it, the form is no Zeitpunkt form, or a time on the
 *   clock meets an unknown zone.
 */
export function readMoment(value: unknown, form: string, zone: string | undefined): MomentReading | undefined {
    if (!isMomentForm(form)) {
        return undefined;
    }
    if (reportsNothing(value)) {
        return EMPTY;
    }
    const read = readInForm(value, form);
    if (read?.kind === 'moment' || read?.kind === 'leer') {
        return read;
    }
    return read?.kind === 'clock' && zone !== undefined
        ? { kind: 'moment', at: momentOnClock(read.day * DAY_MS + read.time, zone) }
        : undefined;
}

/** What Aktiv reads as: on or off, or that the source reports nothing. */
export type ActiveReading = { readonly kind: 'aktiv'; readonly on: boolean } | { readonly kind: 'leer' };

/** The values Aktiv reads, and what each says. */
const ACTIVE_VALUES = new Map<unknown, boolean>([
    [true, true],
    [false, false],
    ['true', true],
    ['false', false],
]);

/**
 * Reads Aktiv (ADR-0136): `true`/`false` and the texts `"true"`/`"false"`; the Leer-Regel's values report nothing.
 *
 * @param value - The reported value.
 * @returns What it reads as; none for any other value.
 */
export function readActive(value: unknown): ActiveReading | undefined {
    if (reportsNothing(value)) {
        return EMPTY;
    }
    const on = ACTIVE_VALUES.get(value);
    return on === undefined ? undefined : { kind: 'aktiv', on };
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
