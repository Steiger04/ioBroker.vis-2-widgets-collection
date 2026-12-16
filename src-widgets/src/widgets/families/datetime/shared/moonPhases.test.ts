/**
 * The main phases of the moon against the United States Naval Observatory (USNO): „Dates of the Primary Phases of
 * the Moon“, https://aa.usno.navy.mil/api/moon/phases/year?year=2026, read on 11 December 2026 — all of 2026, in UTC.
 *
 * @module widgets/families/datetime/shared/moonPhases.test
 */
import { describe, expect, it } from 'vitest';

import { MINUTE } from '@/widgets/families/shared/durations';
import { mainPhasesFrom } from './moonPhases';

const USNO_2026 = [
    ['2026-01-03T10:03Z', 'full'],
    ['2026-01-10T15:48Z', 'lastQuarter'],
    ['2026-01-18T19:52Z', 'new'],
    ['2026-01-26T04:47Z', 'firstQuarter'],
    ['2026-02-01T22:09Z', 'full'],
    ['2026-02-09T12:43Z', 'lastQuarter'],
    ['2026-02-17T12:01Z', 'new'],
    ['2026-02-24T12:27Z', 'firstQuarter'],
    ['2026-03-03T11:38Z', 'full'],
    ['2026-03-11T09:38Z', 'lastQuarter'],
    ['2026-03-19T01:23Z', 'new'],
    ['2026-03-25T19:18Z', 'firstQuarter'],
    ['2026-04-02T02:12Z', 'full'],
    ['2026-04-10T04:51Z', 'lastQuarter'],
    ['2026-04-17T11:52Z', 'new'],
    ['2026-04-24T02:32Z', 'firstQuarter'],
    ['2026-05-01T17:23Z', 'full'],
    ['2026-05-09T21:10Z', 'lastQuarter'],
    ['2026-05-16T20:01Z', 'new'],
    ['2026-05-23T11:11Z', 'firstQuarter'],
    ['2026-05-31T08:45Z', 'full'],
    ['2026-06-08T10:00Z', 'lastQuarter'],
    ['2026-06-15T02:54Z', 'new'],
    ['2026-06-21T21:55Z', 'firstQuarter'],
    ['2026-06-29T23:56Z', 'full'],
    ['2026-07-07T19:29Z', 'lastQuarter'],
    ['2026-07-14T09:43Z', 'new'],
    ['2026-07-21T11:05Z', 'firstQuarter'],
    ['2026-07-29T14:36Z', 'full'],
    ['2026-08-06T02:21Z', 'lastQuarter'],
    ['2026-08-12T17:37Z', 'new'],
    ['2026-08-20T02:46Z', 'firstQuarter'],
    ['2026-08-28T04:18Z', 'full'],
    ['2026-09-04T07:51Z', 'lastQuarter'],
    ['2026-09-11T03:27Z', 'new'],
    ['2026-09-18T20:44Z', 'firstQuarter'],
    ['2026-09-26T16:49Z', 'full'],
    ['2026-10-03T13:25Z', 'lastQuarter'],
    ['2026-10-10T15:50Z', 'new'],
    ['2026-10-18T16:12Z', 'firstQuarter'],
    ['2026-10-26T04:12Z', 'full'],
    ['2026-11-01T20:28Z', 'lastQuarter'],
    ['2026-11-09T07:02Z', 'new'],
    ['2026-11-17T11:48Z', 'firstQuarter'],
    ['2026-11-24T14:53Z', 'full'],
    ['2026-12-01T06:08Z', 'lastQuarter'],
    ['2026-12-09T00:52Z', 'new'],
    ['2026-12-17T05:42Z', 'firstQuarter'],
    ['2026-12-24T01:28Z', 'full'],
    ['2026-12-30T18:59Z', 'lastQuarter'],
] as const;

describe('the main phases of the moon', () => {
    it('are USNO’s of 2026, each to two minutes', () => {
        const own = mainPhasesFrom(Date.parse('2026-01-01T00:00Z'), USNO_2026.length);

        expect(own.map(({ name }) => name)).toEqual(USNO_2026.map(([, name]) => name));
        own.forEach(({ at }, index) =>
            expect(Math.abs(at - Date.parse(USNO_2026[index][0])) / MINUTE).toBeLessThanOrEqual(2),
        );
    });

    it('start with the next one, and a phase that falls right then counts', () => {
        const full = Date.parse('2026-11-24T14:53Z');
        const [first] = mainPhasesFrom(full - 3 * MINUTE, 1);

        expect(first.name).toBe('full');
        expect(mainPhasesFrom(first.at, 1)[0]).toEqual(first);
        expect(mainPhasesFrom(first.at + 1, 2).map(({ name }) => name)).toEqual(['lastQuarter', 'new']);
    });

    it('are none when none are asked for', () => {
        expect(mainPhasesFrom(Date.parse('2026-11-24T14:53Z'), 0)).toEqual([]);
    });
});
