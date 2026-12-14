/**
 * The moon against the United States Naval Observatory (USNO): „Dates of the Primary Phases of the Moon“,
 * https://aa.usno.navy.mil/api/moon/phases/year?year=…, read on 5 December 2026.
 *
 * @module widgets/families/datetime/shared/moon.test
 */
import { describe, expect, it } from 'vitest';

import { moonInk, moonNameOf, moonPhase } from './moon';

/** What the moon takes from one new moon to the next, in minutes. */
const MONTH = 29.53 * 24 * 60;

it.each([
    ['2026-01-03T10:03Z', 'full', 0.5],
    ['2026-01-10T15:48Z', 'in its last quarter', 0.75],
    ['2026-01-18T19:52Z', 'new', 0],
    ['2026-01-26T04:47Z', 'in its first quarter', 0.25],
    ['2026-05-31T08:45Z', 'full', 0.5],
    ['2026-07-07T19:29Z', 'in its last quarter', 0.75],
    ['2026-08-12T17:37Z', 'new', 0],
    ['2026-09-04T07:51Z', 'in its last quarter', 0.75],
    ['2026-09-18T20:44Z', 'in its first quarter', 0.25],
    ['2026-11-24T14:53Z', 'full', 0.5],
    ['2040-06-09T18:03Z', 'new', 0],
])('at %s the moon is %s', (at, _name, phase) => {
    const ahead = ((moonPhase(Date.parse(at)) - phase + 1.5) % 1) - 0.5;
    // To two minutes, as the main phases (ADR-0145 no. 8).
    expect(Math.abs(ahead) * MONTH).toBeLessThan(2);
});

describe('the name of the phase', () => {
    it.each([
        ['2026-08-11', 'waningCrescent'],
        ['2026-08-12', 'new'],
        ['2026-08-13', 'waxingCrescent'],
        ['2026-09-03', 'waningGibbous'],
        ['2026-09-04', 'lastQuarter'],
        ['2026-09-05', 'waningCrescent'],
        ['2026-09-17', 'waxingCrescent'],
        ['2026-09-18', 'firstQuarter'],
        ['2026-09-19', 'waxingGibbous'],
        ['2026-11-23', 'waxingGibbous'],
        ['2026-11-24', 'full'],
        ['2026-11-25', 'waningGibbous'],
    ])('on %s is %s: a quarter has the day it falls on', (day, name) => {
        const start = Date.parse(day);
        expect(moonNameOf(start, start + 24 * 3_600_000)).toBe(name);
    });
});

describe('the drawing', () => {
    /** The part of the disc that is inked, in percent: each half ellipse adds its half, what is drawn twice is clear. */
    const inkOf = (path: string): number => {
        const parts = path.split('M').slice(1);
        const areas = parts.map(part =>
            [...part.matchAll(/A([\d.]+) 1 0 0 ([01])/g)].reduce(
                (sum, [, width, clockwise]) => sum + (clockwise === '1' ? 50 : -50) * Number(width),
                0,
            ),
        );
        return Math.round(Math.abs(Math.abs(areas[0]) - Math.abs(areas[1] ?? 0)));
    };

    it.each([
        ['new', 0, 0],
        ['a crescent', 1 / 6, 25],
        ['in its first quarter', 0.25, 50],
        ['full', 0.5, 100],
        ['waning', 2 / 3, 75],
    ])('is as bright as the moon on every card: %s', (_name, phase, bright) => {
        for (const south of [false, true]) {
            expect(inkOf(moonInk(phase, { south, dark: false }))).toBe(bright);
            // Dark ink on a light card draws what is dark.
            expect(inkOf(moonInk(phase, { south, dark: true }))).toBe(100 - bright);
        }
    });
});
