/**
 * The course of the sun over a day as the Tageskurve draws it. Sunrise and sunset are the USNO's
 * (`lib/datetime/sun.test`): https://aa.usno.navy.mil/api/rstt/oneday.
 *
 * @module lib/datetime/sunCurve.test
 */
import { describe, expect, it } from 'vitest';

import { startOfDay } from './calendarDay';
import { daylightOf, type GeoPoint } from './sun';
import { sunCurve, type SunCurve } from './sunCurve';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const BERLIN = { latitude: 52.52, longitude: 13.405 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };

/** A day in Berlin's zone: when it starts and ends. */
const dayOf = (date: string): [number, number] => {
    const day = Date.parse(`${date}T00:00Z`) / (24 * HOUR);
    return [startOfDay(day, 'Europe/Berlin'), startOfDay(day + 1, 'Europe/Berlin')];
};

const curveOf = (date: string, place: GeoPoint, hour = 12): SunCurve => {
    const [from, to] = dayOf(date);
    return sunCurve({ from, to, place }, from + hour * HOUR);
};

/** Where the curve meets its horizon, in minutes since midnight. */
function crossings(date: string, place: GeoPoint): number[] {
    const [from, to] = dayOf(date);
    const { stretches, horizon } = curveOf(date, place);
    return stretches.slice(1).flatMap(({ light, points: [first] }, index) => {
        if (light === stretches[index].light) {
            return [];
        }
        expect(first.y).toBeCloseTo(horizon, 6);
        return (first.x * (to - from)) / MINUTE;
    });
}

describe('the curve', () => {
    it.each([
        ['an ordinary day', '2026-09-04', BERLIN, 24],
        ['a day of 23 hours', '2026-03-29', BERLIN, 23],
        ['a day of 25 hours', '2026-10-25', BERLIN, 25],
        ['a day that starts in the light', '2026-09-04', SYDNEY, 24],
        ['a day with two sunsets', '2026-07-27', TROMSO, 24],
    ])('meets the horizon at sunrise and sunset on %s', (_case, date, place, hours) => {
        const [from, to] = dayOf(date);
        expect((to - from) / HOUR).toBe(hours);
        const { rises, sets } = daylightOf(from, to, place);
        const named = [...rises, ...sets].sort((a, b) => a - b).map(at => (at - from) / MINUTE);

        const met = crossings(date, place);
        expect(met).toHaveLength(named.length);
        met.forEach((minute, index) => expect(Math.abs(minute - named[index])).toBeLessThanOrEqual(1));
    });

    it('meets it at the USNO’s times in Berlin', () => {
        const [rise, set] = crossings('2026-09-04', BERLIN);

        expect(Math.abs(rise - (6 * 60 + 22))).toBeLessThanOrEqual(1);
        expect(Math.abs(set - (19 * 60 + 48))).toBeLessThanOrEqual(1);
    });
});

describe('the sun on the curve', () => {
    it.each([
        ['in the night before sunrise', 3, false],
        ['in the afternoon', 14, true],
        ['in the night after sunset', 23, false],
    ])('is %s where the time is, above or below the horizon', (_case, hour, up) => {
        const { sun, horizon, stretches } = curveOf('2026-09-04', BERLIN, hour);

        expect(sun.x).toBeCloseTo(hour / 24, 6);
        expect(sun.y < horizon).toBe(up);
        // What has passed ends at the sun.
        const passed = stretches.filter(({ past }) => past).flatMap(({ points }) => points);
        expect(passed[passed.length - 1]).toEqual(sun);
    });

    it.each([
        ['while it is up', 12, 1],
        ['in the middle of the night', 1, 0],
    ])('glows %s: %s:00', (_case, hour, glow) => {
        expect(curveOf('2026-09-04', BERLIN, hour).glow).toBe(glow);
    });

    it('glows ever less in the dusk', () => {
        const [set, later, latest] = [19.75, 20, 20.2].map(hour => curveOf('2026-09-04', BERLIN, hour).glow);

        expect(set).toBe(1);
        expect(later).toBeLessThan(set);
        expect(latest).toBeLessThan(later);
        expect(latest).toBeGreaterThan(0);
    });

    it.each([
        ['never sets under the midnight sun', '2026-06-21', true],
        ['never rises in the polar night', '2026-12-21', false],
    ])('%s', (_case, date, up) => {
        const { stretches, horizon } = curveOf(date, TROMSO);

        expect(stretches.map(({ light }) => light)).toEqual([up, up]);
        expect(horizon).toBe(up ? 1 : 0);
    });
});
