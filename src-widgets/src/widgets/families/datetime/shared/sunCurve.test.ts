/**
 * The course of the sun over a day as the Tageskurve draws it. Sunrise and sunset are the USNO's
 * (`widgets/families/datetime/shared/sun.test`): https://aa.usno.navy.mil/api/rstt/oneday.
 *
 * @module widgets/families/datetime/shared/sunCurve.test
 */
import { describe, expect, it } from 'vitest';

import { startOfDay } from './calendarDay';
import { daylightOf, type GeoPoint } from '@/widgets/families/shared/sun';
import { glowOf, sunCourse, type CoursePoint, type SunCourse } from './sunCurve';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const BERLIN = { latitude: 52.52, longitude: 13.405 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };
const QUITO = { latitude: -0.2, longitude: -78.5 };
const SOUTH_POLE = { latitude: -90, longitude: 0 };

/** A day in Berlin's zone: when it starts and ends. */
const dayOf = (date: string): [number, number] => {
    const day = Date.parse(`${date}T00:00Z`) / (24 * HOUR);
    return [startOfDay(day, 'Europe/Berlin'), startOfDay(day + 1, 'Europe/Berlin')];
};

const courseOf = (date: string, place: GeoPoint): SunCourse => {
    const [from, to] = dayOf(date);
    return sunCourse({ from, to, place });
};

/** Where the sun stands in Berlin at an hour of its day. */
const sunAt = (date: string, hour: number, place: GeoPoint = BERLIN): CoursePoint =>
    courseOf(date, place).sunAt(dayOf(date)[0] + hour * HOUR);

/** Where the course meets its horizon, in minutes since midnight. */
function crossings(date: string, place: GeoPoint): number[] {
    const [from, to] = dayOf(date);
    const { points, horizon } = courseOf(date, place);
    return points
        .filter(({ height }) => height === 0)
        .map(({ x, y }) => {
            expect(y).toBeCloseTo(horizon, 6);
            return (x * (to - from)) / MINUTE;
        });
}

/** The highest point of a stretch or a Jahresspur. */
const highest = (points: readonly CoursePoint[]): number => Math.max(...points.map(({ height }) => height));

describe('the course of the day', () => {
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

    it('has a stretch of daylight from each rise to its set', () => {
        const { daylight, horizon } = courseOf('2026-09-04', SYDNEY);

        // Berlin's day starts in the light of Sydney and ends in it.
        expect(daylight).toHaveLength(2);
        expect(daylight[0][0].x).toBe(0);
        expect(daylight[1][daylight[1].length - 1].x).toBe(1);
        for (const { y } of daylight.flat()) {
            expect(y).toBeLessThanOrEqual(horizon + 1e-9);
        }
    });

    it.each([
        ['under the midnight sun', '2026-06-21', 1],
        ['in the polar night', '2026-12-21', 0],
    ])('never meets the horizon %s', (_case, date, stretches) => {
        const { points, daylight } = courseOf(date, TROMSO);

        expect(points.some(({ height }) => height === 0)).toBe(false);
        expect(daylight).toHaveLength(stretches);
    });
});

describe('the measure of the drawing', () => {
    it.each([
        ['Berlin', BERLIN],
        ['Sydney', SYDNEY],
        ['Tromsø', TROMSO],
        ['Quito', QUITO],
        ['the South Pole', SOUTH_POLE],
    ])('is the year of its place in %s: the horizon stays, and every day fits', (_name, place) => {
        const courses = ['2026-03-20', '2026-06-21', '2026-09-04', '2026-12-21'].map(date => courseOf(date, place));

        for (const { points, tracks, horizon } of courses) {
            expect(Math.abs(horizon - courses[0].horizon)).toBeLessThan(0.01);
            expect(horizon).toBeGreaterThan(0.2);
            expect(horizon).toBeLessThan(0.9);
            for (const { x, y } of [...points, ...tracks.flat(2)]) {
                expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
                expect(Math.max(x, y)).toBeLessThanOrEqual(1);
            }
        }
    });
});

describe('the Jahresspuren', () => {
    it.each(['2026-01-10', '2026-06-21', '2026-12-21'])('go down from the June solstice to December’s on %s', date => {
        const heights = courseOf(date, BERLIN).tracks.map(track => highest(track.flat()));

        expect(heights).toHaveLength(13);
        expect(heights[0]).toBeCloseTo(90 - BERLIN.latitude + 23.44 + 0.83, 0);
        expect(heights[12]).toBeCloseTo(90 - BERLIN.latitude - 23.44 + 0.83, 0);
        expect([...heights].sort((a, b) => b - a)).toEqual(heights);
    });

    it('have their noon where the day has it, whatever the time of the year', () => {
        const { points, tracks } = courseOf('2026-12-13', BERLIN);
        const noonOf = (course: readonly CoursePoint[]): number =>
            course.reduce((top, point) => (point.height > top.height ? point : top)).x;

        for (const track of tracks) {
            // The equation of time moves it by less than half an hour.
            expect(Math.abs(noonOf(track.flat()) - noonOf(points)) * 24 * 60).toBeLessThan(30);
        }
    });

    it('are none above the horizon where the sun does not rise', () => {
        const { tracks } = courseOf('2026-06-21', TROMSO);

        expect(tracks[0]).toHaveLength(1);
        expect(tracks[12]).toEqual([]);
    });
});

describe('the sun on its course', () => {
    it.each([
        ['in the night before sunrise', 3, false],
        ['in the afternoon', 14, true],
        ['in the night after sunset', 23, false],
    ])('is %s where the time is, above or below the horizon', (_case, hour, up) => {
        const { horizon, points } = courseOf('2026-09-04', BERLIN);
        const sun = sunAt('2026-09-04', hour);

        expect(sun.x).toBeCloseTo(hour / 24, 6);
        expect(sun.y < horizon).toBe(up);
        expect(sun.height > 0).toBe(up);
        // On the line: the course has a point every five minutes.
        expect(points.find(({ x }) => Math.abs(x - hour / 24) < 1e-9)?.y).toBeCloseTo(sun.y, 6);
    });

    it.each([
        ['while it is up', 12, 1],
        ['in the middle of the night', 1, 0],
    ])('glows %s: %s:00', (_case, hour, glow) => {
        expect(glowOf(sunAt('2026-09-04', hour).height)).toBe(glow);
    });

    it('glows ever less in the dusk', () => {
        const [set, later, latest] = [19.75, 20, 20.2].map(hour => glowOf(sunAt('2026-09-04', hour).height));

        expect(set).toBe(1);
        expect(later).toBeLessThan(set);
        expect(latest).toBeLessThan(later);
        expect(latest).toBeGreaterThan(0);
    });
});
