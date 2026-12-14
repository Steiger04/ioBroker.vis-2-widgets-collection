/**
 * The Verlauf's series math at its interface: the window of a range, the request of a series, the
 * Verdichtung per step, the valve mean per step, the set point's changes and the live end.
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historySeries.test
 * @remarks
 * Times are built in local time (`new Date(y, m, d, h, min)`), as the range counts days from local
 * midnight, so the tests hold in every time zone.
 */
import { describe, expect, it } from 'vitest';

import {
    latestValue,
    RAW_RECORDS,
    rangeWindow,
    requestOptions,
    setpointChanges,
    stepMeans,
    valueAt,
    valveMeans,
    withLiveEnd,
} from './historySeries';

const MIN = 60_000;
const HOUR = 60 * MIN;

/** 29 Nov 2026, local time. */
const at = (h: number, min = 0, day = 29): number => new Date(2026, 10, day, h, min).getTime();

describe('rangeWindow', () => {
    it('reads Heute from midnight to now, its axis to midnight, in steps of 5 min', () => {
        expect(rangeWindow('heute', at(10, 2))).toEqual({
            start: at(0),
            end: at(10, 2),
            axisEnd: at(0, 0, 30),
            step: 5 * MIN,
        });
    });

    it('reads 7 Tage as six full days plus today, in steps of 1 h', () => {
        expect(rangeWindow('woche', at(10, 2))).toEqual({
            start: at(0, 0, 23),
            end: at(10, 2),
            axisEnd: at(0, 0, 30),
            step: HOUR,
        });
    });
});

describe('requestOptions', () => {
    const win = rangeWindow('heute', at(10, 2));

    it('asks the raw records of a measured series with their quality, the newest first kept', () => {
        expect(requestOptions(win, 'mittel', 'history.0')).toEqual({
            start: at(0),
            end: at(10, 2),
            aggregate: 'none',
            count: RAW_RECORDS,
            q: true,
            returnNewestEntries: true,
            instance: 'history.0',
        });
    });

    it('asks the changes of the set point with their quality at its instance, the newest first kept', () => {
        expect(requestOptions(win, 'wechsel', 'sql.0')).toEqual({
            start: at(0),
            end: at(10, 2),
            aggregate: 'onchange',
            count: 500,
            q: true,
            returnNewestEntries: true,
            instance: 'sql.0',
        });
    });
});

describe('stepMeans (Verdichtung)', () => {
    const win = rangeWindow('heute', at(10, 2));

    it('means the values of each step at the step’s middle, the open step at now', () => {
        const records = [
            { ts: at(9, 50), val: 20 },
            { ts: at(9, 53), val: 21 },
            { ts: at(9, 56), val: 22 },
            { ts: at(10, 1), val: 23 },
        ];

        expect(stepMeans(records, win)).toEqual([
            [at(9, 52) + 30_000, 20.5],
            [at(9, 57) + 30_000, 22],
            [at(10, 2), 23],
        ]);
    });

    it('drops what lies outside the window and what is no number', () => {
        const records = [
            { ts: at(23, 59, 28), val: 18 },
            { ts: at(0, 1), val: null },
            { ts: at(0, 2), val: 'x' },
            { ts: at(0, 3), val: 19 },
            { ts: at(10, 30), val: 25 },
        ];

        expect(stepMeans(records, win)).toEqual([[at(0, 2) + 30_000, 19]]);
    });

    it('drops a placeholder the device had not yet reported (quality 0x20)', () => {
        const records = [
            { ts: at(9, 50), val: 20, q: 0 },
            { ts: at(9, 51), val: 0, q: 0x20 },
        ];

        expect(stepMeans(records, win)).toEqual([[at(9, 52) + 30_000, 20]]);
    });
});

describe('valveMeans', () => {
    it('means two valves per step, a step of one valve alone with its own value', () => {
        const one: [number, number][] = [
            [at(1), 20],
            [at(2), 40],
        ];
        const two: [number, number][] = [
            [at(1), 60],
            [at(3), 10],
        ];

        expect(valveMeans([one, two])).toEqual([
            [at(1), 40],
            [at(2), 40],
            [at(3), 10],
        ]);
    });

    it('is empty without a valve', () => {
        expect(valveMeans([])).toEqual([]);
    });
});

describe('setpointChanges', () => {
    const win = rangeWindow('heute', at(10, 2));

    it('starts with the value before the window at its start and keeps each change', () => {
        const records = [
            { ts: at(20, 0, 28), val: 17 },
            { ts: at(6), val: 21 },
            { ts: at(6, 30), val: 21 },
            { ts: at(9), val: 19.5 },
            { ts: at(11), val: 17 },
        ];

        expect(setpointChanges(records, win)).toEqual([
            [at(0), 17],
            [at(6), 21],
            [at(9), 19.5],
        ]);
    });

    it('drops a placeholder the device had not yet reported (quality 0x20)', () => {
        const records = [
            { ts: at(6), val: 21 },
            { ts: at(9), val: 4.5, q: 0x20 },
        ];

        expect(setpointChanges(records, win)).toEqual([[at(6), 21]]);
    });
});

describe('withLiveEnd', () => {
    const win = rangeWindow('heute', at(10, 2));

    it('extends a line with the reported value at its report and holds it to now', () => {
        const points: [number, number][] = [[at(10), 21]];

        expect(withLiveEnd(points, { value: 21.5, ts: at(10, 4) }, at(10, 5), win, 'linie')).toEqual([
            [at(10), 21],
            [at(10, 4), 21.5],
            [at(10, 5), 21.5],
        ]);
    });

    it('holds an older report from the last point to now', () => {
        const points: [number, number][] = [[at(10), 21]];

        expect(withLiveEnd(points, { value: 21, ts: at(8) }, at(10, 5), win, 'linie')).toEqual([
            [at(10), 21],
            [at(10, 5), 21],
        ]);
    });

    it('draws the open step of the valve bars from the reported mean', () => {
        const points: [number, number][] = [
            [at(9, 57) + 30_000, 40],
            [at(10, 2), 50],
        ];

        expect(withLiveEnd(points, { value: 80, ts: at(10, 3) }, at(10, 4), win, 'balken')).toEqual([
            [at(9, 57) + 30_000, 40],
            [at(10, 2) + 30_000, 80],
        ]);
    });

    it('keeps the points without a report', () => {
        const points: [number, number][] = [[at(10), 21]];

        expect(withLiveEnd(points, undefined, at(10, 5), win, 'linie')).toBe(points);
    });
});

describe('valueAt and latestValue', () => {
    const step = 5 * MIN;
    const points: [number, number][] = [
        [at(10), 21],
        [at(10, 5), 21.5],
    ];

    it('reads a mean at the point nearest the pointer within a step', () => {
        expect(valueAt(points, at(10, 4), step, 'linie')).toBe(21.5);
        expect(valueAt(points, at(11), step, 'linie')).toBeUndefined();
    });

    it('reads a step at the last change before the pointer', () => {
        expect(valueAt(points, at(10, 4), step, 'stufe')).toBe(21);
        expect(valueAt(points, at(11), step, 'stufe')).toBe(21.5);
        expect(valueAt(points, at(9), step, 'stufe')).toBeUndefined();
    });

    it('reads the newest value', () => {
        expect(latestValue(points)).toBe(21.5);
        expect(latestValue([])).toBeUndefined();
    });
});
