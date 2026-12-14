/**
 * Points in time as a Wertezuordnung stores their format (ADR-0120): `timestamp`, `iso` or a
 * pattern such as `YYYY_MM_DD HH:mm`, in the grammar of `widgets/families/shared/timeFormat`.
 *
 * @module widgets/families/heating/shared/timePoint
 * @remarks
 * The heating reads a pattern as local time, in the zone of the device; a field the pattern does
 * not carry reads as 1 January 1970, 00:00:00, and a field out of its range (e.g. month 13) gives no
 * time. Anything that does not read as a point in time gives `undefined`.
 *
 * Writing is the inverse, from the same grammar (ADR-0120, Nachtrag 2026-11-29; ADR-0133 no. 7): a
 * pattern writes the fields of local time through the grammar's pattern text, tokens zero-padded,
 * dropping what it does not carry (seconds, milliseconds); `iso` writes UTC ISO text, `timestamp`
 * writes milliseconds. A written value reads back as the same point in time, down to the pattern's
 * precision.
 */
import { patternText, readTimeFormat, type TimeFields } from '@/widgets/families/shared/timeFormat';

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

/** The fields of a local time, in the zone of the device. */
const localFields = (date: Date): TimeFields => ({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
});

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
    return patternText(localFields(date), format);
}
