/**
 * Points in time as a Wertezuordnung stores their format (ADR-0120): `timestamp`, `iso` or a
 * pattern such as `YYYY_MM_DD HH:mm`, in the grammar of `lib/widgetFamily/timeFormat`.
 *
 * @module lib/heating/timePoint
 * @remarks
 * The heating reads a pattern as local time, in the zone of the device; a field the pattern does
 * not carry reads as 1 January 1970, 00:00:00, and a field out of its range (e.g. month 13) gives no
 * time. Anything that does not read as a point in time gives `undefined`.
 *
 * Writing is the inverse, from the same grammar (ADR-0120, Nachtrag 2026-11-29): a pattern writes
 * local time with its tokens zero-padded and drops what it does not carry (seconds, milliseconds),
 * `iso` writes UTC ISO text, `timestamp` writes milliseconds. A written value reads back as the
 * same point in time, down to the pattern's precision.
 */
import {
    PATTERN_TOKENS,
    patternPieces,
    readTimeFormat,
    type TimeField,
    type TimeFields,
} from '../widgetFamily/timeFormat';

/** A local time from its parts; `undefined` when a part is out of its range (e.g. month 13). */
function localTime(values: TimeFields): number | undefined {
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
    const read = readTimeFormat(value, format);
    if (!read) {
        return undefined;
    }
    return 'moment' in read ? read.moment : localTime(read.fields);
}

/** The date part of a local time. */
function partOf(date: Date, part: TimeField): number {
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
    const pieces = patternPieces(format);
    if (!pieces.some(piece => 'token' in piece)) {
        return undefined;
    }
    return pieces
        .map(piece =>
            'token' in piece
                ? String(partOf(date, PATTERN_TOKENS[piece.token])).padStart(piece.token.length, '0')
                : piece.literal,
        )
        .join('');
}
