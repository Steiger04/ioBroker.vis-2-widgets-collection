/**
 * The writing table of the heating (ADR-0120, ADR-0133 no. 7): what its time-point writer and the
 * Urlaub writing on top of it send to a device today, in Berlin and in Auckland. Every result is a
 * fixed value; the table holds after the time format grammar learns to write, unchanged.
 *
 * @module widgets/families/heating/shared/writingTable.test
 * @remarks
 * A pattern writes the local fields of a `Date` in the zone of the device. Those follow the zone of
 * the process, which a worker thread cannot change, so each zone writes in a Node process of its
 * own, started with `TZ` set — the seam of the reading table. The writing modules reach it bundled
 * by esbuild; the bundle goes in on stdin (it carries the Heizzonen-Lesung and is too long for an
 * argument), font and image imports load empty.
 *
 * Expectations are derived from the zone rules: in 2026 Berlin is UTC+1 (CET) and UTC+2 (CEST, from
 * 29 March 01:00 UTC to 25 October 01:00 UTC); Auckland is UTC+12 (NZST) and UTC+13 (NZDT, until
 * 4 April 14:00 UTC and from 26 September 14:00 UTC); in 1970 Auckland kept no summer time.
 */
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSync } from 'esbuild';
import { beforeAll, describe, expect, it } from 'vitest';

import type { WriteStep } from './useOrderedWrite';

/** A point in time written in a format: the device value, `null` for nothing written. */
interface TimeRow {
    readonly case: string;
    /** The point in time as UTC ISO text, or a number that is no time (`NaN`, `Infinity`). */
    readonly time: string | number;
    readonly format: string;
    readonly berlin: string | number | null;
    readonly auckland: string | number | null;
}

/** The Prüfmoment, 4 September 2026, 14:05 in Berlin (CEST) and 00:05 on the 5th in Auckland (NZST). */
const PRUEFMOMENT = '2026-09-04T12:05:00.000Z';

/** The Prüfmoment with seconds and milliseconds: 14:05:30.750 in Berlin, 00:05:30.750 in Auckland. */
const WITH_SECONDS = '2026-09-04T12:05:30.750Z';

const TIMESTAMPS: readonly TimeRow[] = [
    { case: 'milliseconds', time: PRUEFMOMENT, format: 'timestamp', berlin: 1788523500000, auckland: 1788523500000 },
    {
        case: 'milliseconds kept',
        time: WITH_SECONDS,
        format: 'timestamp',
        berlin: 1788523530750,
        auckland: 1788523530750,
    },
    { case: 'the epoch', time: '1970-01-01T00:00:00.000Z', format: 'timestamp', berlin: 0, auckland: 0 },
    {
        case: 'before the epoch',
        time: '1969-12-31T00:00:00.000Z',
        format: 'timestamp',
        berlin: -86400000,
        auckland: -86400000,
    },
    { case: 'no time (NaN)', time: Number.NaN, format: 'timestamp', berlin: null, auckland: null },
    { case: 'no time (Infinity)', time: Number.POSITIVE_INFINITY, format: 'timestamp', berlin: null, auckland: null },
];

const ISO: readonly TimeRow[] = [
    { case: 'UTC text', time: PRUEFMOMENT, format: 'iso', berlin: PRUEFMOMENT, auckland: PRUEFMOMENT },
    { case: 'milliseconds kept', time: WITH_SECONDS, format: 'iso', berlin: WITH_SECONDS, auckland: WITH_SECONDS },
    {
        case: 'the epoch',
        time: '1970-01-01T00:00:00.000Z',
        format: 'iso',
        berlin: '1970-01-01T00:00:00.000Z',
        auckland: '1970-01-01T00:00:00.000Z',
    },
    { case: 'no time (NaN)', time: Number.NaN, format: 'iso', berlin: null, auckland: null },
];

const PATTERNS_WITH_DATE: readonly TimeRow[] = [
    {
        case: 'date and minutes',
        time: PRUEFMOMENT,
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_09_04 14:05',
        auckland: '2026_09_05 00:05',
    },
    {
        case: 'seconds and milliseconds dropped',
        time: WITH_SECONDS,
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_09_04 14:05',
        auckland: '2026_09_05 00:05',
    },
    {
        case: 'date and seconds, other separators',
        time: WITH_SECONDS,
        format: 'DD.MM.YYYY HH:mm:ss',
        berlin: '04.09.2026 14:05:30',
        auckland: '05.09.2026 00:05:30',
    },
    {
        case: 'a date only',
        time: PRUEFMOMENT,
        format: 'DD.MM.YYYY',
        berlin: '04.09.2026',
        auckland: '05.09.2026',
    },
    {
        case: 'single digits padded with zeros',
        time: '2026-03-05T06:04:09.000Z',
        format: 'YYYY_MM_DD HH:mm:ss',
        berlin: '2026_03_05 07:04:09',
        auckland: '2026_03_05 19:04:09',
    },
    {
        case: 'no separators',
        time: '2026-03-05T06:04:09.000Z',
        format: 'YYYYMMDDHHmmss',
        berlin: '20260305070409',
        auckland: '20260305190409',
    },
    {
        case: 'letters stand for themselves',
        time: WITH_SECONDS,
        format: 'YYYY-MM-DDTHH:mm:ss',
        berlin: '2026-09-04T14:05:30',
        auckland: '2026-09-05T00:05:30',
    },
    {
        case: 'winter in Berlin, summer in Auckland',
        time: '2026-01-15T07:00:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_01_15 08:00',
        auckland: '2026_01_15 20:00',
    },
    {
        case: 'new year in both zones',
        time: '2026-12-31T23:30:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2027_01_01 00:30',
        auckland: '2027_01_01 12:30',
    },
    {
        case: 'the epoch (the writability probe)',
        time: '1970-01-01T00:00:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '1970_01_01 01:00',
        auckland: '1970_01_01 12:00',
    },
    { case: 'no time (NaN)', time: Number.NaN, format: 'YYYY_MM_DD HH:mm', berlin: null, auckland: null },
];

/** A pattern without a date writes the local time of day and nothing else. */
const PATTERNS_WITHOUT_DATE: readonly TimeRow[] = [
    { case: 'minutes', time: PRUEFMOMENT, format: 'HH:mm', berlin: '14:05', auckland: '00:05' },
    { case: 'seconds', time: WITH_SECONDS, format: 'HH:mm:ss', berlin: '14:05:30', auckland: '00:05:30' },
    { case: 'other separator', time: '2026-03-05T06:04:09.000Z', format: 'HH.mm', berlin: '07.04', auckland: '19.04' },
    { case: 'with a word', time: PRUEFMOMENT, format: 'HH:mm Uhr', berlin: '14:05 Uhr', auckland: '00:05 Uhr' },
    {
        case: 'the epoch (the writability probe)',
        time: '1970-01-01T00:00:00.000Z',
        format: 'HH:mm',
        berlin: '01:00',
        auckland: '12:00',
    },
];

/** A pattern without a token writes nothing, whatever the time. */
const WITHOUT_TOKEN: readonly TimeRow[] = [
    { case: 'a word', time: PRUEFMOMENT, format: 'never', berlin: null, auckland: null },
    { case: 'lower-case letters only', time: PRUEFMOMENT, format: 'hh:nn', berlin: null, auckland: null },
    { case: 'the epoch', time: '1970-01-01T00:00:00.000Z', format: 'never', berlin: null, auckland: null },
];

/**
 * The gap and the doubled hour of both zones. No point in time lies in a gap: the minute before it
 * writes the hour before, the moment of the change the hour after. The two points an hour apart in
 * the doubled hour write the same pattern; only `iso` tells them apart.
 */
const SUMMER_TIME: readonly TimeRow[] = [
    {
        case: 'Berlin gap, the minute before',
        time: '2026-03-29T00:59:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_03_29 01:59',
        auckland: '2026_03_29 13:59',
    },
    {
        case: 'Berlin gap, the change',
        time: '2026-03-29T01:00:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_03_29 03:00',
        auckland: '2026_03_29 14:00',
    },
    {
        case: 'Berlin gap, half an hour after',
        time: '2026-03-29T01:30:00.000Z',
        format: 'HH:mm',
        berlin: '03:30',
        auckland: '14:30',
    },
    {
        case: 'Berlin doubled hour, the first',
        time: '2026-10-25T00:30:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_10_25 02:30',
        auckland: '2026_10_25 13:30',
    },
    {
        case: 'Berlin doubled hour, the second',
        time: '2026-10-25T01:30:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_10_25 02:30',
        auckland: '2026_10_25 14:30',
    },
    {
        case: 'Berlin doubled hour, the second as ISO',
        time: '2026-10-25T01:30:00.000Z',
        format: 'iso',
        berlin: '2026-10-25T01:30:00.000Z',
        auckland: '2026-10-25T01:30:00.000Z',
    },
    {
        case: 'Auckland gap, the minute before',
        time: '2026-09-26T13:59:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_09_26 15:59',
        auckland: '2026_09_27 01:59',
    },
    {
        case: 'Auckland gap, the change',
        time: '2026-09-26T14:00:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_09_26 16:00',
        auckland: '2026_09_27 03:00',
    },
    {
        case: 'Auckland gap, half an hour after',
        time: '2026-09-26T14:30:00.000Z',
        format: 'HH:mm:ss',
        berlin: '16:30:00',
        auckland: '03:30:00',
    },
    {
        case: 'Auckland doubled hour, the first',
        time: '2026-04-04T13:30:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_04_04 15:30',
        auckland: '2026_04_05 02:30',
    },
    {
        case: 'Auckland doubled hour, the second',
        time: '2026-04-04T14:30:00.000Z',
        format: 'YYYY_MM_DD HH:mm',
        berlin: '2026_04_04 16:30',
        auckland: '2026_04_05 02:30',
    },
];

/** One step of the Urlaub sequence as the ordered write gets it. */
type Step = WriteStep;

/** An Urlaub planned from scratch: the stored formats, the draft, and the sequence each zone writes. */
interface HolidayRow {
    readonly case: string;
    /** The time format of Beginn; none leaves Beginn unbound. */
    readonly beginFormat?: string;
    readonly endFormat: string;
    readonly begin?: string;
    readonly end: string;
    readonly berlin: readonly Step[];
    readonly auckland: readonly Step[];
}

/** The steps after the points in time: the trigger through the operating mode, the set-point last. */
const TAIL: readonly Step[] = [
    { field: 'betriebsart', neutral: 'urlaub' },
    { field: 'soll', value: 17 },
];

const HOLIDAYS: readonly HolidayRow[] = [
    {
        case: 'Beginn and Ende as a pattern with a date',
        beginFormat: 'YYYY_MM_DD HH:mm',
        endFormat: 'YYYY_MM_DD HH:mm',
        begin: WITH_SECONDS,
        end: '2026-09-11T12:05:00.000Z',
        berlin: [
            { field: 'urlaubBeginn', value: '2026_09_04 14:05' },
            { field: 'urlaubEnde', value: '2026_09_11 14:05' },
            ...TAIL,
        ],
        auckland: [
            { field: 'urlaubBeginn', value: '2026_09_05 00:05' },
            { field: 'urlaubEnde', value: '2026_09_12 00:05' },
            ...TAIL,
        ],
    },
    {
        case: 'Beginn as a timestamp, Ende as ISO',
        beginFormat: 'timestamp',
        endFormat: 'iso',
        begin: WITH_SECONDS,
        end: '2026-09-11T12:05:00.000Z',
        berlin: [
            { field: 'urlaubBeginn', value: 1788523530750 },
            { field: 'urlaubEnde', value: '2026-09-11T12:05:00.000Z' },
            ...TAIL,
        ],
        auckland: [
            { field: 'urlaubBeginn', value: 1788523530750 },
            { field: 'urlaubEnde', value: '2026-09-11T12:05:00.000Z' },
            ...TAIL,
        ],
    },
    {
        case: 'Beginn with seconds, Ende without a date',
        beginFormat: 'DD.MM.YYYY HH:mm:ss',
        endFormat: 'HH:mm',
        begin: WITH_SECONDS,
        end: '2026-09-11T12:05:00.000Z',
        berlin: [
            { field: 'urlaubBeginn', value: '04.09.2026 14:05:30' },
            { field: 'urlaubEnde', value: '14:05' },
            ...TAIL,
        ],
        auckland: [
            { field: 'urlaubBeginn', value: '05.09.2026 00:05:30' },
            { field: 'urlaubEnde', value: '00:05' },
            ...TAIL,
        ],
    },
    {
        case: 'Ende only, in the second of Berlin’s doubled hours',
        endFormat: 'YYYY_MM_DD HH:mm',
        end: '2026-10-25T01:30:00.000Z',
        berlin: [{ field: 'urlaubEnde', value: '2026_10_25 02:30' }, ...TAIL],
        auckland: [{ field: 'urlaubEnde', value: '2026_10_25 14:30' }, ...TAIL],
    },
    {
        case: 'Ende in a pattern without a token: nothing to plan',
        beginFormat: 'YYYY_MM_DD HH:mm',
        endFormat: 'never',
        begin: WITH_SECONDS,
        end: '2026-09-11T12:05:00.000Z',
        berlin: [],
        auckland: [],
    },
];

/**
 * The Ende a pill sets, written: its days added on the local calendar of the device, so the clock
 * time stays across a change of the clocks and the moment moves by an hour.
 */
interface PillRow {
    readonly case: string;
    readonly days: number;
    /** The Beginn; none counts from `now`. */
    readonly begin?: string;
    readonly now: string;
    readonly berlin: { readonly pattern: string; readonly iso: string };
    readonly auckland: { readonly pattern: string; readonly iso: string };
}

const PILLS: readonly PillRow[] = [
    {
        case: 'a week from Beginn, over Berlin’s gap',
        days: 7,
        begin: '2026-03-25T12:00:00.000Z',
        now: '2026-03-25T11:00:00.000Z',
        berlin: { pattern: '2026_04_01 13:00', iso: '2026-04-01T11:00:00.000Z' },
        auckland: { pattern: '2026_04_02 01:00', iso: '2026-04-01T12:00:00.000Z' },
    },
    {
        case: 'a week from now, over Auckland’s doubled hour',
        days: 7,
        now: '2026-04-01T12:00:00.000Z',
        berlin: { pattern: '2026_04_08 14:00', iso: '2026-04-08T12:00:00.000Z' },
        auckland: { pattern: '2026_04_09 01:00', iso: '2026-04-08T13:00:00.000Z' },
    },
    {
        case: 'a weekend, no change',
        days: 2,
        begin: PRUEFMOMENT,
        now: PRUEFMOMENT,
        berlin: { pattern: '2026_09_06 14:05', iso: '2026-09-06T12:05:00.000Z' },
        auckland: { pattern: '2026_09_07 00:05', iso: '2026-09-06T12:05:00.000Z' },
    },
    {
        case: 'two weeks from Beginn, over Auckland’s gap',
        days: 14,
        begin: '2026-09-20T12:00:00.000Z',
        now: '2026-09-20T12:00:00.000Z',
        berlin: { pattern: '2026_10_04 14:00', iso: '2026-10-04T12:00:00.000Z' },
        auckland: { pattern: '2026_10_05 00:00', iso: '2026-10-04T11:00:00.000Z' },
    },
];

const TIME_ROWS = [
    ...TIMESTAMPS,
    ...ISO,
    ...PATTERNS_WITH_DATE,
    ...PATTERNS_WITHOUT_DATE,
    ...WITHOUT_TOKEN,
    ...SUMMER_TIME,
];

/** A point in time of a row in ms; a number stays as it is. */
const msOf = (time: string | number): number => (typeof time === 'number' ? time : Date.parse(time));

/** What the table hands to each zone; numbers that are no time travel as text. */
const INPUT = {
    times: TIME_ROWS.map(row => [String(msOf(row.time)), row.format]),
    holidays: HOLIDAYS.map(row => ({
        beginFormat: row.beginFormat,
        endFormat: row.endFormat,
        begin: row.begin === undefined ? undefined : msOf(row.begin),
        end: msOf(row.end),
    })),
    pills: PILLS.map(row => ({
        days: row.days,
        begin: row.begin === undefined ? undefined : msOf(row.begin),
        now: msOf(row.now),
    })),
};

/**
 * Writes the rows with the heating's writing and prints the results. The Urlaub data are bound by
 * hand, as the pick stores them: a writable set-point, Beginn and Ende in their time format (a
 * `timestamp` in a number state), Urlaub through the operating mode.
 */
const WRITER = `
import { deviceTimePoint } from './timePoint';
import { readZone } from './zoneReading';
import {
    holidayPillEnd,
    holidaySteps,
    holidaySurface,
} from '../HeatingBoostHolidayCollectionWidget/holidaySurfaceModel';

const { times, holidays, pills } = ${JSON.stringify(INPUT)};
const orNull = value => (value === undefined ? null : value);
const bind = (field, type, mapping) => ({
    [field]: 'dev.0.room.' + field,
    [field + 'Object']: { _id: 'dev.0.room.' + field, type, write: true },
    ...(mapping ? { [field + 'Zuordnung']: mapping } : {}),
});
const timeBinding = (field, format) =>
    format ? bind(field, format === 'timestamp' ? 'number' : 'string', { zeitformat: format }) : {};
process.stdout.write(
    JSON.stringify({
        times: times.map(([time, format]) => orNull(deviceTimePoint(Number(time), format))),
        holidays: holidays.map(({ beginFormat, endFormat, begin, end }) => {
            const zone = readZone(
                {
                    ...bind('soll', 'number'),
                    ...timeBinding('urlaubBeginn', beginFormat),
                    ...timeBinding('urlaubEnde', endFormat),
                    ...bind('betriebsart', 'number', { auto: [0], manuell: [1], urlaub: [2] }),
                },
                {},
            );
            return holidaySteps(holidaySurface(zone, {}), zone, { begin, end, temperature: 17 });
        }),
        pills: pills.map(({ days, begin, now }) => {
            const end = holidayPillEnd(days, begin, now);
            return { pattern: deviceTimePoint(end, 'YYYY_MM_DD HH:mm'), iso: deviceTimePoint(end, 'iso') };
        }),
    }),
);
`;

/** What one zone wrote. */
interface Writings {
    readonly times: readonly (string | number | null)[];
    readonly holidays: readonly (readonly Step[])[];
    readonly pills: readonly { readonly pattern: string; readonly iso: string }[];
}

const ZONES = { berlin: 'Europe/Berlin', auckland: 'Pacific/Auckland' } as const;

type Zone = keyof typeof ZONES;

const writings = {} as Record<Zone, Writings>;

beforeAll(() => {
    const script = buildSync({
        stdin: { contents: WRITER, resolveDir: dirname(fileURLToPath(import.meta.url)), loader: 'ts' },
        bundle: true,
        format: 'esm',
        platform: 'node',
        loader: { '.woff2': 'empty', '.png': 'empty', '.svg': 'empty', '.css': 'empty' },
        logLevel: 'error',
        write: false,
    }).outputFiles[0].text;
    for (const zone of Object.keys(ZONES) as Zone[]) {
        const output = execFileSync(process.execPath, ['--input-type=module'], {
            input: script,
            env: { ...process.env, TZ: ZONES[zone] },
            encoding: 'utf8',
        });
        writings[zone] = JSON.parse(output) as Writings;
    }
    // One bundle and a process per zone: more than the default hook time under load.
});

describe.each(Object.keys(ZONES) as Zone[])('the heating writes in %s', zone => {
    describe.each([
        ['a timestamp in milliseconds', TIMESTAMPS],
        ['ISO text in UTC', ISO],
        ['a pattern with a date', PATTERNS_WITH_DATE],
        ['a pattern without a date, the time of day', PATTERNS_WITHOUT_DATE],
        ['a pattern without a token, nothing', WITHOUT_TOKEN],
        ['around the gap and the doubled hour', SUMMER_TIME],
    ] as const)('%s', (_name, rows) => {
        it.each(rows.map(row => [row.case, row] as const))('%s', (_case, row) => {
            expect(writings[zone].times[TIME_ROWS.indexOf(row)]).toBe(row[zone]);
        });
    });

    it.each(HOLIDAYS.map((row, index) => [row.case, row, index] as const))(
        'the Urlaub sequence: %s',
        (_case, row, index) => {
            expect(writings[zone].holidays[index]).toEqual(row[zone]);
        },
    );

    it.each(PILLS.map((row, index) => [row.case, row, index] as const))(
        'the Ende of a pill: %s',
        (_case, row, index) => {
            expect(writings[zone].pills[index]).toEqual(row[zone]);
        },
    );
});
