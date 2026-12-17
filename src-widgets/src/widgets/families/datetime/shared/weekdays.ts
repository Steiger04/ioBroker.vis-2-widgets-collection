/**
 * The Wochentage of a Tageszeit (ADR-0132 with its Nachtrag 2026-12-11): read and written in their stored form,
 * ordered by the Wochenbeginn and worded.
 *
 * @module widgets/families/datetime/shared/weekdays
 * @remarks
 * Shared by the Wecker, the Zeitraum and the Monatsblatt. A Wochentag counts 0 = Sunday … 6 = Saturday, as
 * `Date.getDay()` does. Two forms: `liste`, a JSON list of those numbers (the default), and `kuerzel`, the two-letter
 * BYDAY codes of RFC 5545 with commas (`MO,TU,WE,TH,FR`), as alexa2 keeps them. Both read leniently and never as
 * daily; the short text, the spoken text and the Wochenbeginn work on the days read, not on the form. Pure.
 */
import { translate } from '@/core/util/translate';
import { framedWeekdayName } from './framedUnits';
import { formatterOf } from '@/widgets/families/shared/formatters';
import { reportsNothing } from './valueForms';

/** What a Wochentage state reads as: its days, or that it reports nothing. */
export type WeekdaysReading =
    /** The chosen days, ascending, without repeats; an empty list is no day. */
    | { readonly kind: 'days'; readonly days: readonly number[] }
    /** The source reports nothing. */
    | { readonly kind: 'leer' };

/** A JSON text as what it holds; none where it is no JSON. */
function listOf(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
}

/** Whether an entry counts a Wochentag: 0 to 6, or 7 for Sunday as Cron counts it. */
const isCounted = (entry: unknown): entry is number =>
    Number.isInteger(entry) && (entry as number) >= 0 && (entry as number) <= 7;

/** Wochentage ascending, without repeats, 7 as 0. */
const normalised = (days: readonly number[]): number[] => [...new Set(days.map(day => day % 7))].sort((a, b) => a - b);

/** The stored forms of Wochentage, the default first. */
export const WEEKDAYS_FORMS: readonly string[] = ['liste', 'kuerzel'];

/** The form of Wochentage without a stored one. */
const DEFAULT_FORM = 'liste';

/**
 * Whether a stored form is one of the Wochentage: one this version reads and writes.
 *
 * @param form - The stored form.
 * @returns Whether it is.
 */
export const isWeekdaysForm = (form: string): boolean => WEEKDAYS_FORMS.includes(form);

/** The BYDAY codes of RFC 5545, by Wochentag: `SU` is 0. */
const CODES: readonly string[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** The order of the ISO week, Monday first: the order codes are written in. */
const ISO_WEEK: readonly number[] = [1, 2, 3, 4, 5, 6, 0];

/** BYDAY codes as their days: any case, spaces around each, repeats, any order; an unknown or empty part reads none. */
function codesOf(value: unknown): WeekdaysReading | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const days = value.split(',').map(part => CODES.indexOf(part.trim().toUpperCase()));
    return days.includes(-1) ? undefined : { kind: 'days', days: normalised(days) };
}

/**
 * Reads a Wochentage state leniently in its stored form (ADR-0132 no. 2 with its Nachtrag 2026-12-11): `liste` the
 * stored JSON text or a real array, 7 as Sunday (Cron); `kuerzel` the BYDAY codes in any case, with spaces; both
 * with repeats and in any order. Anything else does not read, and never as daily; the Leer-Regel's values report
 * nothing in either form.
 *
 * @param value - The reported value.
 * @param form - The stored form; `liste` without one.
 * @returns Its days; none where it does not read as Wochentage in the form, or the form is none of them.
 */
export function readWeekdays(value: unknown, form: string = DEFAULT_FORM): WeekdaysReading | undefined {
    if (!isWeekdaysForm(form)) {
        return undefined;
    }
    if (reportsNothing(value)) {
        return { kind: 'leer' };
    }
    if (form === 'kuerzel') {
        return codesOf(value);
    }
    const list = typeof value === 'string' ? listOf(value) : value;
    if (!Array.isArray(list) || !list.every(isCounted)) {
        return undefined;
    }
    return { kind: 'days', days: normalised(list) };
}

/**
 * Writes Wochentage in their stored form: `liste` a JSON text, ascending, without repeats, 0 = Sunday (ADR-0132
 * no. 1); `kuerzel` the BYDAY codes in the order of the ISO week, Monday first, upper case, without spaces and
 * repeats — none chosen is `''`, which reports nothing.
 *
 * @param days - The chosen days; none chosen is `[]` (`liste`) or `''` (`kuerzel`).
 * @param form - The stored form; `liste` without one.
 * @returns The text, e.g. `[1,2,3,4,5]` or `MO,TU,WE,TH,FR`.
 */
export function writeWeekdays(days: readonly number[], form: string = DEFAULT_FORM): string {
    const chosen = normalised(days);
    if (form === 'kuerzel') {
        return ISO_WEEK.filter(day => chosen.includes(day))
            .map(day => CODES[day])
            .join(',');
    }
    return JSON.stringify(chosen);
}

/** The object types Wochentage go into, per form: a list also into `json` and `array`, codes only as text. */
const TAKING_TYPES: Readonly<Record<string, readonly unknown[]>> = {
    liste: ['string', 'json', 'array', 'mixed'],
    kuerzel: ['string', 'mixed'],
};

/**
 * Whether a state takes Wochentage in a form: a `number` state is no Wochentage state, codes go only into text.
 *
 * @param type - Its `common.type`.
 * @param form - The stored form; `liste` without one.
 * @returns Whether it does; never for a form that is none of the Wochentage.
 */
export const takesWeekdays = (type: unknown, form: string = DEFAULT_FORM): boolean =>
    isWeekdaysForm(form) && TAKING_TYPES[form].includes(type);

/** The Wochentag a week starts on by `firstDayOfWeek` (ADR-0132 no. 6). */
const BY_SETTING: Readonly<Record<string, number>> = { sunday: 0, monday: 1 };

/** The vis-2 languages whose date-fns locale starts the week on Sunday (`en-US`, `pt`); the others on Monday. */
const SUNDAY_LANGUAGES: readonly string[] = ['en', 'pt'];

/**
 * The Wochenbeginn: `firstDayOfWeek` of ioBroker's system settings, else the language's. No widget has a field
 * for it.
 *
 * @param system - ioBroker's system settings (`system.config` `common`).
 * @param lang - The language of the widget.
 * @returns The Wochentag the week starts on, 0 = Sunday.
 */
export function weekStartOf(system: { readonly firstDayOfWeek?: unknown } | undefined, lang: string): number {
    const setting = system?.firstDayOfWeek;
    if (typeof setting === 'string' && Object.hasOwn(BY_SETTING, setting)) {
        return BY_SETTING[setting];
    }
    return SUNDAY_LANGUAGES.includes(lang) ? 0 : 1;
}

/**
 * The seven Wochentage from the Wochenbeginn on.
 *
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @returns The days in the order of the week.
 */
export const weekOrder = (start: number): number[] => Array.from({ length: 7 }, (_day, index) => (start + index) % 7);

/** Sunday, 4 January 1970, in ms: the day a Wochentag's name is read from. */
const A_SUNDAY = Date.UTC(1970, 0, 4);

/** The length of a name as `Intl` writes it. */
const NAME_LENGTHS = { kurz: 'short', schmal: 'narrow', lang: 'long' } as const;

/**
 * The name of a Wochentag, as `Intl` writes it in the language: short without its dot for a button, narrow where
 * the short one does not fit (the Monatsblatt's head), long for a screen reader.
 *
 * @param day - The Wochentag, 0 = Sunday.
 * @param lang - The language of the widget.
 * @param length - `kurz`, `schmal` or `lang`.
 * @returns The name, e.g. „Mo“ or „Montag“.
 */
export const weekdayName = (day: number, lang: string, length: keyof typeof NAME_LENGTHS): string =>
    formatterOf(lang, { weekday: NAME_LENGTHS[length], timeZone: 'UTC' })
        .format(A_SUNDAY + day * 86_400_000)
        .replace(/\.$/, '');

/** Saturday and Sunday: exactly these two are the weekend. */
const WEEKEND: readonly number[] = [0, 6];

/** From this many days on, a run is worded as a span. */
const SPAN_FROM = 3;

/**
 * The short text of Wochentage: all seven „täglich“, none „an keinem Tag“, exactly Saturday and Sunday
 * „Wochenende“; else, in the order of the week from its Wochenbeginn, runs of three days or more as a span of the
 * short names („Mo–Fr“), other days one by one. A run never jumps over the end of the week back to its start.
 *
 * @param days - The chosen days, 0 = Sunday, ascending without repeats.
 * @param lang - The language of the widget.
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @returns The text, e.g. „Mo–Fr, So“.
 */
export const weekdaysText = (days: readonly number[], lang: string, start: number): string =>
    worded(
        days,
        start,
        name => weekdayName(name, lang, 'kurz'),
        (first, last) => `${weekdayName(first, lang, 'kurz')}–${weekdayName(last, lang, 'kurz')}`,
    );

/**
 * The short text of Wochentage as a screen reader reads it (ADR-0143 Nr. 8): the same words and runs as
 * {@link weekdaysText}, each day by its whole name, a span with the catalog's „bis“ („Montag bis Freitag“), its days
 * in the case its words ask for (ru „с понедельника до пятницы“).
 *
 * @param days - The chosen days, 0 = Sunday, ascending without repeats.
 * @param lang - The language of the widget.
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @returns The text, e.g. „Montag bis Freitag, Sonntag“.
 */
export const spokenWeekdaysText = (days: readonly number[], lang: string, start: number): string =>
    worded(
        days,
        start,
        name => weekdayName(name, lang, 'lang'),
        (first, last) => translate('datetime_vorlesen_spanne', framedWeekdayName(first), framedWeekdayName(last)),
    );

/**
 * Wochentage in words: the words of all, none and the weekend, else runs of three days or more as spans, other days
 * one by one, in the order of the week from its Wochenbeginn.
 *
 * @param days - The chosen days, 0 = Sunday, ascending without repeats.
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @param name - The name of a day.
 * @param span - A span from its first to its last day, each 0 = Sunday.
 * @returns The text.
 */
function worded(
    days: readonly number[],
    start: number,
    name: (day: number) => string,
    span: (first: number, last: number) => string,
): string {
    if (days.length === 7) {
        return translate('datetime_wochentage_taeglich');
    }
    if (!days.length) {
        return translate('datetime_wochentage_keiner');
    }
    if (days.length === WEEKEND.length && WEEKEND.every(day => days.includes(day))) {
        return translate('datetime_wochentage_wochenende');
    }
    const runs: number[][] = [];
    let previous = -2;
    weekOrder(start).forEach((day, place) => {
        if (!days.includes(day)) {
            return;
        }
        if (place === previous + 1) {
            runs[runs.length - 1].push(day);
        } else {
            runs.push([day]);
        }
        previous = place;
    });
    return runs
        .flatMap(run => (run.length >= SPAN_FROM ? [span(run[0], run[run.length - 1])] : run.map(name)))
        .join(', ');
}
