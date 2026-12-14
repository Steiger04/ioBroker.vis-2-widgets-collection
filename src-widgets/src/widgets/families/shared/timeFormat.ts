/**
 * The grammar of stored time formats (ADR-0120, ADR-0131): points in time as `timestamp`, `iso` or a
 * pattern such as `YYYY_MM_DD HH:mm`, durations in a stored unit, and the clock form of a remaining
 * time.
 *
 * @module widgets/families/shared/timeFormat
 * @remarks
 * A pattern knows the tokens `YYYY`, `MM`, `DD`, `HH`, `mm` and `ss`; every other character stands
 * for itself. A `timestamp` below 10^11 reads as seconds (10^11 s lie in the year 5138, 10^11 ms in
 * 1973), else as milliseconds — the ioBroker convention. ISO text reads by `Date.parse`.
 *
 * The grammar reads a pattern into the fields it carries and stops there: it applies no zone,
 * supplies no missing date and checks no range. A family turns the fields into a point in time by
 * its own rule. The writing direction is the inverse and zone-free as well: fields → the text of a
 * pattern (`patternText`); which fields a family writes, and in which zone, stays its own.
 *
 * A duration reads as an amount of `ms`, `s`, `min` or `h`, or as `h:mm` text (`H:MM`, optionally `:SS`, then also
 * with a unit in words behind it). Reading all five does not offer them: which units a family stores is its own choice.
 */

/** The tokens of a pattern and the field of a point in time each sets. */
export const PATTERN_TOKENS = {
    YYYY: 'year',
    MM: 'month',
    DD: 'day',
    HH: 'hour',
    mm: 'minute',
    ss: 'second',
} as const;

/** A token of a pattern. */
export type PatternToken = keyof typeof PATTERN_TOKENS;

/** A field of a point in time that a pattern can carry. */
export type TimeField = (typeof PATTERN_TOKENS)[PatternToken];

/** The fields a pattern carried, as written (month 1–12, no range checked). */
export type TimeFields = Partial<Record<TimeField, number>>;

/** One piece of a pattern: a token, or a character standing for itself. */
export type PatternPiece = { readonly token: PatternToken } | { readonly literal: string };

/** What a value reads as: a moment (ms since the epoch), or the fields of a pattern. */
export type TimeFormatReading = { readonly moment: number } | { readonly fields: TimeFields };

/** Below this a timestamp counts in seconds. */
const SECONDS_BELOW = 1e11;

/**
 * Splits a pattern into its tokens and the characters between them, in order.
 *
 * @param pattern - The pattern, e.g. `DD.MM.YYYY HH:mm`.
 * @returns Its pieces.
 */
export function patternPieces(pattern: string): PatternPiece[] {
    const pieces: PatternPiece[] = [];
    let rest = pattern;
    while (rest) {
        const token = (Object.keys(PATTERN_TOKENS) as PatternToken[]).find(name => rest.startsWith(name));
        if (token) {
            pieces.push({ token });
            rest = rest.slice(token.length);
        } else {
            pieces.push({ literal: rest[0] });
            rest = rest.slice(1);
        }
    }
    return pieces;
}

/**
 * Writes fields as the text of a pattern — the inverse of reading a pattern: every token zero-padded
 * to its length, every other character as in the pattern; a field the pattern does not carry is
 * left out. Zone-free: the fields are written as given, and what a missing field means is the
 * family's.
 *
 * @param fields - The fields to write (month 1–12).
 * @param pattern - The pattern, e.g. `DD.MM.YYYY HH:mm`.
 * @returns The text; `undefined` when a token of the pattern has no field or the pattern has no
 *   token.
 */
export function patternText(fields: TimeFields, pattern: string): string | undefined {
    const pieces = patternPieces(pattern);
    if (!pieces.some(piece => 'token' in piece)) {
        return undefined;
    }
    let text = '';
    for (const piece of pieces) {
        if ('literal' in piece) {
            text += piece.literal;
            continue;
        }
        const value = fields[PATTERN_TOKENS[piece.token]];
        if (value === undefined) {
            return undefined;
        }
        text += String(value).padStart(piece.token.length, '0');
    }
    return text;
}

/** A pattern as a regular expression with the field of each group, in order. */
function patternOf(format: string): { regex: RegExp; fields: TimeField[] } {
    const fields: TimeField[] = [];
    let source = '';
    for (const piece of patternPieces(format)) {
        if ('token' in piece) {
            fields.push(PATTERN_TOKENS[piece.token]);
            source += piece.token === 'YYYY' ? '(\\d{4})' : '(\\d{1,2})';
        } else {
            source += piece.literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
    }
    return { regex: new RegExp(`^\\s*${source}\\s*$`), fields };
}

/** A reported value as a finite number: a number, or text that reads as one; else `undefined`. */
function finiteNumberOf(value: unknown): number | undefined {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    return typeof number === 'number' && Number.isFinite(number) ? number : undefined;
}

/**
 * Reads a reported value in a stored time format.
 *
 * @param value - The reported value.
 * @param format - The stored time format: `timestamp`, `iso` or a pattern.
 * @returns The moment of a `timestamp` or ISO text, the fields of a pattern; `undefined` when the
 *   value does not read in that format.
 */
export function readTimeFormat(value: unknown, format: string): TimeFormatReading | undefined {
    if (format === 'timestamp') {
        const number = finiteNumberOf(value);
        if (number === undefined) {
            return undefined;
        }
        return { moment: Math.abs(number) < SECONDS_BELOW ? number * 1000 : number };
    }
    if (typeof value !== 'string' || value.trim() === '') {
        return undefined;
    }
    if (format === 'iso') {
        const moment = Date.parse(value);
        return Number.isNaN(moment) ? undefined : { moment };
    }
    const { regex, fields } = patternOf(format);
    const match = regex.exec(value);
    if (!match || !fields.length) {
        return undefined;
    }
    const read: TimeFields = {};
    fields.forEach((field, index) => {
        read[field] = Number(match[index + 1]);
    });
    return { fields: read };
}

/** The units a duration reads in: an amount of milliseconds, seconds, minutes or hours, or `H:MM[:SS]` text. */
export type DurationUnit = 'ms' | 's' | 'min' | 'h' | 'h:mm';

/** A unit counted as an amount. */
export type AmountUnit = Exclude<DurationUnit, 'h:mm'>;

/** Milliseconds per unit of an amount. */
export const MS_PER_UNIT: Readonly<Record<AmountUnit, number>> = { ms: 1, s: 1000, min: 60_000, h: 3_600_000 };

/**
 * `H:MM`, optionally `:SS`; minutes and seconds two digits below 60. With all three parts a unit in words may follow
 * (`00:04:59 min`): they say themselves what they count. After two parts it may not, since `4:59 min` means minutes and
 * seconds; AM and PM are no unit.
 */
const CLOCK_TEXT = /^\s*(\d+):([0-5]\d)(?::([0-5]\d)(?:\s+(?![ap]m\s*$)\p{L}+\.?)?)?\s*$/iu;

/**
 * An amount as a duration.
 *
 * @param amount - The amount.
 * @param unit - Its unit.
 * @returns The duration in milliseconds.
 */
export const durationMs = (amount: number, unit: AmountUnit): number => amount * MS_PER_UNIT[unit];

/**
 * Reads a reported value as a duration.
 *
 * @param value - The reported value: an amount (also as text) or, for `h:mm`, `H:MM[:SS]` text.
 * @param unit - The stored unit.
 * @returns The duration in milliseconds (an amount below zero stays below zero); `undefined` when
 *   the value does not read in that unit.
 */
export function readDuration(value: unknown, unit: DurationUnit): number | undefined {
    if (unit === 'h:mm') {
        const match = typeof value === 'string' ? CLOCK_TEXT.exec(value) : null;
        if (!match) {
            return undefined;
        }
        const [, hours, minutes, seconds = '0'] = match;
        return durationMs(Number(hours), 'h') + durationMs(Number(minutes), 'min') + durationMs(Number(seconds), 's');
    }
    const amount = finiteNumberOf(value);
    return amount === undefined ? undefined : durationMs(amount, unit);
}

/**
 * Writes a remaining time in its clock form: `m:ss`, from one hour on `h:mm:ss`. A started second
 * counts as a whole one, so the time shows `0:00` only once it has run out.
 *
 * @param ms - The remaining time in milliseconds; below 0 counts as 0.
 * @returns The text, e.g. `9:59`.
 */
export function durationClockText(ms: number): string {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const seconds = String(total % 60).padStart(2, '0');
    const minutes = Math.floor(total / 60) % 60;
    const hours = Math.floor(total / 3600);
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
