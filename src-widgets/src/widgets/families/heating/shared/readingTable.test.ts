/**
 * The reading table of the heating (ADR-0120): what its point-in-time and duration reading make of
 * about forty reported values today, in Berlin and in Auckland. Every result is a fixed value; the
 * table holds after the time format grammar moves, unchanged.
 *
 * @module widgets/families/heating/shared/readingTable.test
 * @remarks
 * A pattern reads in the zone of the device, through the local fields of a `Date`. Those follow the
 * zone of the process, which a worker thread cannot change, so each zone reads in a Node process of
 * its own, started with `TZ` set. The reading modules reach it bundled by esbuild.
 *
 * Kept as today, not as it should be: a pattern without a date reads as 1 January 1970 in the zone
 * of the device.
 */
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSync } from 'esbuild';
import { beforeAll, describe, expect, it } from 'vitest';

import type { MappingUnit } from '@/widgets/families/shared/valueMapping';

/** A reported value read as a point in time: the time as UTC ISO text, `null` for no time. */
interface TimeRow {
    readonly case: string;
    readonly format: string;
    readonly value: unknown;
    readonly berlin: string | null;
    readonly auckland: string | null;
}

/** A reported amount read as a duration in milliseconds. */
interface DurationRow {
    readonly unit: MappingUnit;
    readonly amount: number;
    readonly berlin: number;
    readonly auckland: number;
}

/** The Prüfmoment, 4 September 2026, 14:05 in Berlin (CEST) and 00:05 on the 5th in Auckland (NZST). */
const PRUEFMOMENT = '2026-09-04T12:05:00.000Z';

const TIMESTAMPS: readonly TimeRow[] = [
    { case: 'seconds', format: 'timestamp', value: 1788523500, berlin: PRUEFMOMENT, auckland: PRUEFMOMENT },
    { case: 'milliseconds', format: 'timestamp', value: 1788523500000, berlin: PRUEFMOMENT, auckland: PRUEFMOMENT },
    { case: 'seconds as text', format: 'timestamp', value: '1788523500', berlin: PRUEFMOMENT, auckland: PRUEFMOMENT },
    {
        case: 'seconds as text with blanks',
        format: 'timestamp',
        value: ' 1788523500 ',
        berlin: PRUEFMOMENT,
        auckland: PRUEFMOMENT,
    },
    {
        case: 'just below 10^11: seconds',
        format: 'timestamp',
        value: 99999999999,
        berlin: '5138-11-16T09:46:39.000Z',
        auckland: '5138-11-16T09:46:39.000Z',
    },
    {
        case: '10^11: milliseconds',
        format: 'timestamp',
        value: 100000000000,
        berlin: '1973-03-03T09:46:40.000Z',
        auckland: '1973-03-03T09:46:40.000Z',
    },
    {
        case: 'zero',
        format: 'timestamp',
        value: 0,
        berlin: '1970-01-01T00:00:00.000Z',
        auckland: '1970-01-01T00:00:00.000Z',
    },
    {
        case: 'negative seconds',
        format: 'timestamp',
        value: -86400,
        berlin: '1969-12-31T00:00:00.000Z',
        auckland: '1969-12-31T00:00:00.000Z',
    },
    {
        case: 'fraction of a second',
        format: 'timestamp',
        value: 1.5,
        berlin: '1970-01-01T00:00:01.500Z',
        auckland: '1970-01-01T00:00:01.500Z',
    },
    { case: 'text that is no number', format: 'timestamp', value: 'abc', berlin: null, auckland: null },
    { case: 'empty text', format: 'timestamp', value: '', berlin: null, auckland: null },
    { case: 'boolean', format: 'timestamp', value: true, berlin: null, auckland: null },
];

const ISO: readonly TimeRow[] = [
    { case: 'UTC', format: 'iso', value: '2026-09-04T12:05:00Z', berlin: PRUEFMOMENT, auckland: PRUEFMOMENT },
    {
        case: 'with an offset',
        format: 'iso',
        value: '2026-09-04T14:05:00+02:00',
        berlin: PRUEFMOMENT,
        auckland: PRUEFMOMENT,
    },
    {
        case: 'without an offset: local time',
        format: 'iso',
        value: '2026-09-04T14:05:00',
        berlin: PRUEFMOMENT,
        auckland: '2026-09-04T02:05:00.000Z',
    },
    {
        case: 'a date only: UTC midnight',
        format: 'iso',
        value: '2026-09-04',
        berlin: '2026-09-04T00:00:00.000Z',
        auckland: '2026-09-04T00:00:00.000Z',
    },
    { case: 'text that is no date', format: 'iso', value: 'yesterday', berlin: null, auckland: null },
    { case: 'a number', format: 'iso', value: 1788523500000, berlin: null, auckland: null },
];

const PATTERNS_WITH_DATE: readonly TimeRow[] = [
    {
        case: 'date and minutes',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_09_04 14:05',
        berlin: PRUEFMOMENT,
        auckland: '2026-09-04T02:05:00.000Z',
    },
    {
        case: 'date and seconds, other separators',
        format: 'DD.MM.YYYY HH:mm:ss',
        value: '04.09.2026 14:05:30',
        berlin: '2026-09-04T12:05:30.000Z',
        auckland: '2026-09-04T02:05:30.000Z',
    },
    {
        case: 'a date only: local midnight',
        format: 'DD.MM.YYYY',
        value: '04.09.2026',
        berlin: '2026-09-03T22:00:00.000Z',
        auckland: '2026-09-03T12:00:00.000Z',
    },
    {
        case: 'single digits',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_9_4 7:05',
        berlin: '2026-09-04T05:05:00.000Z',
        auckland: '2026-09-03T19:05:00.000Z',
    },
    {
        case: 'winter in Berlin, summer in Auckland',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_01_15 08:00',
        berlin: '2026-01-15T07:00:00.000Z',
        auckland: '2026-01-14T19:00:00.000Z',
    },
    { case: 'a day out of range', format: 'YYYY_MM_DD HH:mm', value: '2026_02_30 10:00', berlin: null, auckland: null },
    {
        case: 'more than the pattern carries',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_09_04 14:05:00',
        berlin: null,
        auckland: null,
    },
];

/** Kept as today: a pattern without a date lies on 1 January 1970 in the zone of the device. */
const PATTERNS_WITHOUT_DATE: readonly TimeRow[] = [
    {
        case: 'minutes',
        format: 'HH:mm',
        value: '07:30',
        berlin: '1970-01-01T06:30:00.000Z',
        auckland: '1969-12-31T19:30:00.000Z',
    },
    {
        case: 'seconds',
        format: 'HH:mm:ss',
        value: '23:59:59',
        berlin: '1970-01-01T22:59:59.000Z',
        auckland: '1970-01-01T11:59:59.000Z',
    },
    {
        case: 'midnight',
        format: 'HH:mm',
        value: '00:00',
        berlin: '1969-12-31T23:00:00.000Z',
        auckland: '1969-12-31T12:00:00.000Z',
    },
    { case: 'an hour out of range', format: 'HH:mm', value: '24:00', berlin: null, auckland: null },
    { case: 'a number', format: 'HH:mm', value: 730, berlin: null, auckland: null },
];

/**
 * The gap and the doubled hour of both zones, as a pattern and as ISO text without an offset. In
 * 2026 Berlin skips 02:00–03:00 on 29 March and repeats it on 25 October; Auckland repeats it on
 * 5 April and skips it on 27 September.
 */
const SUMMER_TIME: readonly TimeRow[] = [
    {
        case: 'Berlin gap, pattern: no time',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_03_29 02:30',
        berlin: null,
        auckland: '2026-03-28T13:30:00.000Z',
    },
    {
        case: 'Berlin gap, ISO: the offset before the change',
        format: 'iso',
        value: '2026-03-29T02:30:00',
        berlin: '2026-03-29T01:30:00.000Z',
        auckland: '2026-03-28T13:30:00.000Z',
    },
    {
        case: 'Berlin doubled hour, pattern: the first one',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_10_25 02:30',
        berlin: '2026-10-25T00:30:00.000Z',
        auckland: '2026-10-24T13:30:00.000Z',
    },
    {
        case: 'Berlin doubled hour, ISO: the first one',
        format: 'iso',
        value: '2026-10-25T02:30:00',
        berlin: '2026-10-25T00:30:00.000Z',
        auckland: '2026-10-24T13:30:00.000Z',
    },
    {
        case: 'Auckland doubled hour, pattern: the first one',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_04_05 02:30',
        berlin: '2026-04-05T00:30:00.000Z',
        auckland: '2026-04-04T13:30:00.000Z',
    },
    {
        case: 'Auckland doubled hour, ISO: the first one',
        format: 'iso',
        value: '2026-04-05T02:30:00',
        berlin: '2026-04-05T00:30:00.000Z',
        auckland: '2026-04-04T13:30:00.000Z',
    },
    {
        case: 'Auckland gap, pattern: no time',
        format: 'YYYY_MM_DD HH:mm',
        value: '2026_09_27 02:30',
        berlin: '2026-09-27T00:30:00.000Z',
        auckland: null,
    },
    {
        case: 'Auckland gap, ISO: the offset before the change',
        format: 'iso',
        value: '2026-09-27T02:30:00',
        berlin: '2026-09-27T00:30:00.000Z',
        auckland: '2026-09-26T14:30:00.000Z',
    },
];

const DURATIONS: readonly DurationRow[] = [
    { unit: 's', amount: 90, berlin: 90_000, auckland: 90_000 },
    { unit: 's', amount: 0, berlin: 0, auckland: 0 },
    { unit: 's', amount: 1.5, berlin: 1_500, auckland: 1_500 },
    { unit: 's', amount: -5, berlin: -5_000, auckland: -5_000 },
    { unit: 's', amount: 86_400, berlin: 86_400_000, auckland: 86_400_000 },
    { unit: 'min', amount: 15, berlin: 900_000, auckland: 900_000 },
    { unit: 'min', amount: 0, berlin: 0, auckland: 0 },
    { unit: 'min', amount: 0.5, berlin: 30_000, auckland: 30_000 },
    { unit: 'min', amount: 1_440, berlin: 86_400_000, auckland: 86_400_000 },
    { unit: 'min', amount: -1, berlin: -60_000, auckland: -60_000 },
];

const TIME_ROWS = [...TIMESTAMPS, ...ISO, ...PATTERNS_WITH_DATE, ...PATTERNS_WITHOUT_DATE, ...SUMMER_TIME];

/** Reads the rows given on stdin with the heating's reading and writes the results to stdout. */
const READER = `
import { readFileSync } from 'node:fs';
import { durationMs } from '../../shared/timeFormat';
import { parseTimePoint } from './timePoint';

const { times, durations } = JSON.parse(readFileSync(0, 'utf8'));
const iso = time => (time === undefined ? null : new Date(time).toISOString());
process.stdout.write(
    JSON.stringify({
        times: times.map(([format, value]) => iso(parseTimePoint(value, format))),
        durations: durations.map(([unit, amount]) => durationMs(amount, unit)),
    }),
);
`;

/** What one zone read. */
interface Readings {
    readonly times: readonly (string | null)[];
    readonly durations: readonly number[];
}

const ZONES = { berlin: 'Europe/Berlin', auckland: 'Pacific/Auckland' } as const;

type Zone = keyof typeof ZONES;

const readings = {} as Record<Zone, Readings>;

beforeAll(() => {
    const script = buildSync({
        stdin: { contents: READER, resolveDir: dirname(fileURLToPath(import.meta.url)), loader: 'ts' },
        bundle: true,
        format: 'esm',
        platform: 'node',
        write: false,
    }).outputFiles[0].text;
    const input = JSON.stringify({
        times: TIME_ROWS.map(row => [row.format, row.value]),
        durations: DURATIONS.map(row => [row.unit, row.amount]),
    });
    for (const zone of Object.keys(ZONES) as Zone[]) {
        const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
            input,
            env: { ...process.env, TZ: ZONES[zone] },
            encoding: 'utf8',
        });
        readings[zone] = JSON.parse(output) as Readings;
    }
});

describe.each(Object.keys(ZONES) as Zone[])('the heating reads in %s', zone => {
    describe.each([
        ['a timestamp in seconds or milliseconds', TIMESTAMPS],
        ['ISO text', ISO],
        ['a pattern with a date', PATTERNS_WITH_DATE],
        ['a pattern without a date, as 1970', PATTERNS_WITHOUT_DATE],
        ['the gap and the doubled hour', SUMMER_TIME],
    ] as const)('%s', (_name, rows) => {
        it.each(rows.map(row => [row.case, row] as const))('%s', (_case, row) => {
            expect(readings[zone].times[TIME_ROWS.indexOf(row)]).toBe(row[zone]);
        });
    });

    it.each(DURATIONS.map((row, index) => [`${row.amount} ${row.unit}`, row, index] as const))(
        'a duration of %s',
        (_name, row, index) => {
            expect(readings[zone].durations[index]).toBe(row[zone]);
        },
    );
});
