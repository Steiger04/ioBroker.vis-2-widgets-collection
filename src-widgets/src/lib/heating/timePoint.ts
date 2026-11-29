/**
 * Points in time as a Wertezuordnung stores their format (ADR-0120): `timestamp`, `iso` or a
 * pattern such as `YYYY_MM_DD HH:mm`.
 *
 * @module lib/heating/timePoint
 * @remarks
 * A pattern knows the tokens `YYYY`, `MM`, `DD`, `HH`, `mm` and `ss`; every other character stands
 * for itself. A pattern time carries no zone and reads as local time. A `timestamp` below 10^11
 * reads as seconds (10^11 s lie in the year 5138, 10^11 ms in 1973), else as milliseconds — the
 * ioBroker convention. Anything that does not read as a point in time gives `undefined`.
 *
 * Writing is the inverse, from the same grammar (ADR-0120, Nachtrag 2026-11-29): a pattern writes
 * local time with its tokens zero-padded and drops what it does not carry (seconds, milliseconds),
 * `iso` writes UTC ISO text, `timestamp` writes milliseconds. A written value reads back as the
 * same point in time, down to the pattern's precision.
 */

/** The tokens of a pattern and the date part each sets. */
const TOKENS = {
    YYYY: 'year',
    MM: 'month',
    DD: 'day',
    HH: 'hour',
    mm: 'minute',
    ss: 'second',
} as const;

type Part = (typeof TOKENS)[keyof typeof TOKENS];

/** Below this a timestamp counts in seconds. */
const SECONDS_BELOW = 1e11;

/** One piece of a pattern: a token, or a character standing for itself. */
type Piece = { readonly token: keyof typeof TOKENS } | { readonly literal: string };

/** A pattern split into its tokens and the characters between them, in order. */
function piecesOf(format: string): Piece[] {
    const pieces: Piece[] = [];
    let rest = format;
    while (rest) {
        const token = (Object.keys(TOKENS) as (keyof typeof TOKENS)[]).find(name => rest.startsWith(name));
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

/** A pattern as a regular expression with the date part of each group, in order. */
function patternOf(format: string): { regex: RegExp; parts: Part[] } {
    const parts: Part[] = [];
    let source = '';
    for (const piece of piecesOf(format)) {
        if ('token' in piece) {
            parts.push(TOKENS[piece.token]);
            source += piece.token === 'YYYY' ? '(\\d{4})' : '(\\d{1,2})';
        } else {
            source += piece.literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
    }
    return { regex: new RegExp(`^\\s*${source}\\s*$`), parts };
}

/** A local time from its parts; `undefined` when a part is out of its range (e.g. month 13). */
function localTime(values: Partial<Record<Part, number>>): number | undefined {
    const { year = 1970, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = values;
    const date = new Date(year, month - 1, day, hour, minute, second);
    const fits =
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day &&
        date.getHours() === hour &&
        date.getMinutes() === minute &&
        date.getSeconds() === second;
    return fits ? date.getTime() : undefined;
}

/**
 * Reads a reported value as a point in time.
 *
 * @param value - The reported device value.
 * @param format - The stored time format: `timestamp`, `iso` or a pattern.
 * @returns Milliseconds since the epoch; `undefined` when the value does not read in that format.
 */
export function parseTimePoint(value: unknown, format: string): number | undefined {
    if (format === 'timestamp') {
        const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
        if (typeof number !== 'number' || !Number.isFinite(number)) {
            return undefined;
        }
        return Math.abs(number) < SECONDS_BELOW ? number * 1000 : number;
    }
    if (typeof value !== 'string' || value.trim() === '') {
        return undefined;
    }
    if (format === 'iso') {
        const time = Date.parse(value);
        return Number.isNaN(time) ? undefined : time;
    }
    const { regex, parts } = patternOf(format);
    const match = regex.exec(value);
    if (!match || !parts.length) {
        return undefined;
    }
    const values: Partial<Record<Part, number>> = {};
    parts.forEach((part, index) => {
        values[part] = Number(match[index + 1]);
    });
    return localTime(values);
}

/** The date part of a local time. */
function partOf(date: Date, part: Part): number {
    switch (part) {
        case 'year':
            return date.getFullYear();
        case 'month':
            return date.getMonth() + 1;
        case 'day':
            return date.getDate();
        case 'hour':
            return date.getHours();
        case 'minute':
            return date.getMinutes();
        default:
            return date.getSeconds();
    }
}

/**
 * Writes a point in time as the device takes it — the inverse of {@link parseTimePoint}.
 *
 * @param time - Milliseconds since the epoch.
 * @param format - The stored time format: `timestamp`, `iso` or a pattern.
 * @returns The device value; `undefined` for an invalid time or a pattern without a token.
 */
export function deviceTimePoint(time: number, format: string): string | number | undefined {
    if (!Number.isFinite(time)) {
        return undefined;
    }
    if (format === 'timestamp') {
        return time;
    }
    const date = new Date(time);
    if (format === 'iso') {
        return date.toISOString();
    }
    const pieces = piecesOf(format);
    if (!pieces.some(piece => 'token' in piece)) {
        return undefined;
    }
    return pieces
        .map(piece =>
            'token' in piece
                ? String(partOf(date, TOKENS[piece.token])).padStart(piece.token.length, '0')
                : piece.literal,
        )
        .join('');
}
