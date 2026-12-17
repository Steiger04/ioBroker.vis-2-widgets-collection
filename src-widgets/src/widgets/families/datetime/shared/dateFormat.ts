/**
 * How the date-and-time family writes a date (ADR-0128): by a name that says which parts it has, in the
 * order of the language, or by a pattern.
 *
 * @module widgets/families/datetime/shared/dateFormat
 * @remarks
 * Names and order are the browser's, in the language of vis-2; the region of the device does not count.
 * Pure.
 */
import { dateOf, dayOfDate } from './calendarDay';
import { formatterOf } from '@/widgets/families/shared/formatters';

/** The formats the browser writes, by their stored names. */
const NAMED = {
    lang: { weekday: 'long', day: 'numeric', month: 'long' },
    langJahr: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
    kurz: { weekday: 'short', day: 'numeric', month: 'short' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

/** The pattern of a date without one. */
const NO_PATTERN = 'DD.MM.YYYY';

/**
 * The width of a short date in em, while nothing is measured: a Datumsmuster no longer than that is never the reason
 * a widget leaves something out (`widgets/families/datetime/shared/leftOutReasons`).
 */
export const SHORT_DATE = 9.6;

/** How a date is written. */
export interface DateFormat {
    /** The language of the widget. */
    readonly lang: string;
    /** The stored `datumsformat`; an unknown one reads as `lang`. */
    readonly name: unknown;
    /** The stored `datumsmuster`, for `muster`. */
    readonly pattern?: string;
    /** The date format of ioBroker, for `system`. */
    readonly system?: string;
    /** Whether names are shortened, where the format has a short form ({@link hasShortForm}). */
    readonly short?: boolean;
    /** `false`: the formats the browser writes go without the weekday. */
    readonly weekday?: false;
}

/** What the browser writes for a day, in parts. */
const partsBy = (day: number, lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormatPart[] =>
    formatterOf(lang, { ...options, timeZone: 'UTC' }).formatToParts(dateOf(day));

/** The month alone, as the browser writes it. */
const MONTH_ALONE = {
    kurz: { month: 'short' },
    lang: { month: 'long' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const joined = (parts: readonly Intl.DateTimeFormatPart[]): string => parts.map(part => part.value).join('');

/** A name in the form it takes beside a day, without its dot. */
function nameOf(day: number, lang: string, type: 'weekday' | 'month', length: 'kurz' | 'lang'): string {
    const name = partsBy(day, lang, NAMED[length]).find(part => part.type === type)?.value ?? '';
    // Chinese: the browser keeps the number of the month apart from its 月.
    return /^\d+$/.test(name) ? joined(partsBy(day, lang, MONTH_ALONE.kurz)) : name.replace(/\.$/, '');
}

const twoDigits = (value: number): string => String(value % 100).padStart(2, '0');

/** What the tokens of a pattern stand for; `besideDay`: whether the pattern has the day of the month. */
function tokensOf(day: number, lang: string, besideDay: boolean): Readonly<Record<string, () => string>> {
    const date = dateOf(day);
    return {
        D: () => String(date.getUTCDate()),
        DD: () => twoDigits(date.getUTCDate()),
        ddd: () => nameOf(day, lang, 'weekday', 'kurz'),
        dddd: () => nameOf(day, lang, 'weekday', 'lang'),
        M: () => String(date.getUTCMonth() + 1),
        MM: () => twoDigits(date.getUTCMonth() + 1),
        MMM: () => nameOf(day, lang, 'month', 'kurz'),
        // Russian, Polish and Ukrainian decline it beside a day.
        MMMM: () => (besideDay ? nameOf(day, lang, 'month', 'lang') : joined(partsBy(day, lang, MONTH_ALONE.lang))),
        YY: () => twoDigits(date.getUTCFullYear()),
        YYYY: () => String(date.getUTCFullYear()),
    };
}

/** A pattern in pieces: text in brackets, equal letters in one case, and what stands between them. */
const PIECES = /\[[^\]]*\]|([A-Za-z])\1*|[^A-Za-z[]+|\[/g;

/** A date by a pattern, in parts. */
function partsByPattern(day: number, lang: string, pattern: string): string[] {
    const pieces = pattern.match(PIECES) ?? [];
    const tokens = tokensOf(
        day,
        lang,
        pieces.some(piece => piece === 'D' || piece === 'DD'),
    );
    return pieces.map(piece => tokens[piece]?.() ?? piece.replace(/^\[(.*)\]$/s, '$1'));
}

/** A date in its parts; a format has the same parts on every day. */
function partsOf(day: number, { lang, name, pattern, system, short, weekday }: DateFormat): string[] {
    if (name === 'muster' || name === 'system') {
        return partsByPattern(day, lang, (name === 'muster' ? pattern : system)?.trim() || NO_PATTERN);
    }
    const options: Intl.DateTimeFormatOptions = {
        ...(NAMED[name as keyof typeof NAMED] ?? NAMED.lang),
        ...(short && { weekday: 'short', month: 'short' }),
        ...(weekday === false && { weekday: undefined }),
    };
    return partsBy(day, lang, options).map(part => part.value);
}

/**
 * Writes a date.
 *
 * @param day - The calendar day (`widgets/families/datetime/shared/calendarDay`).
 * @param format - How it is written.
 * @returns The text, e.g. „Freitag, 4. September“.
 */
export const formatDate = (day: number, format: DateFormat): string => partsOf(day, format).join('');

/**
 * Whether a format has a short form: only the long ones. A pattern stays as the user wrote it.
 *
 * @param name - The stored `datumsformat`.
 * @returns Whether it has one.
 */
export const hasShortForm = (name: unknown): boolean => !['kurz', 'system', 'muster'].includes(name as string);

/** Days with every month and every weekday, all with two digits. */
const SAMPLE = [
    ...Array.from({ length: 12 }, (_day, month) => dayOfDate(Date.UTC(2026, month, 28))),
    ...Array.from({ length: 7 }, (_day, index) => dayOfDate(Date.UTC(2026, 0, 20 + index))),
];

/**
 * The longest date of a format, for whoever measures its width: which letters and digits are the widest
 * is up to the font.
 *
 * @param format - How it is written.
 * @returns The parts of the date, each with everything it may read.
 */
export function longestDate(format: DateFormat): string[][] {
    const dates = SAMPLE.map(day => partsOf(day, format));
    return dates[0].map((_part, index) => [
        ...new Set(
            dates.flatMap(parts =>
                /\d/.test(parts[index])
                    ? [...'0123456789'].map(digit => parts[index].replace(/\d/g, digit))
                    : parts[index],
            ),
        ),
    ]);
}
