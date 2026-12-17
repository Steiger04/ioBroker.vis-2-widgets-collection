/**
 * The sun against the United States Naval Observatory (USNO): „Complete Sun and Moon Data for One Day“,
 * https://aa.usno.navy.mil/api/rstt/oneday?date=…&coords=…&tz=…, read on 5 December 2026.
 *
 * @module widgets/families/datetime/shared/sun.test
 */
import { describe, expect, it } from 'vitest';

import { calendarDayOf, startOfDay } from './calendarDay';
import { HORIZON, daylightOf, sunAzimuth, sunHeight, type Daylight } from '@/widgets/families/shared/sun';

const MINUTE = 60_000;

const PLACES = {
    Berlin: { latitude: 52.52, longitude: 13.405, zone: 'Europe/Berlin' },
    Sydney: { latitude: -33.87, longitude: 151.21, zone: 'Australia/Sydney' },
    Tromsø: { latitude: 69.65, longitude: 18.96, zone: 'Europe/Oslo' },
} as const;

/** The sun of a calendar day, as clocks there show it. */
function sunOf(place: keyof typeof PLACES, date: string): Daylight {
    const { zone } = PLACES[place];
    const day = calendarDayOf(Date.parse(`${date}T12:00Z`), zone);
    return daylightOf(startOfDay(day, zone), startOfDay(day + 1, zone), PLACES[place]);
}

describe('sunrise and sunset', () => {
    it.each([
        ['Berlin', '2026-06-21', ['04:43'], ['21:33'], 1],
        ['Berlin', '2026-09-04', ['06:22'], ['19:48'], 1],
        ['Berlin', '2026-12-21', ['08:15'], ['15:54'], 1],
        ['Sydney', '2026-06-21', ['07:00'], ['16:54'], 1],
        ['Sydney', '2026-09-04', ['06:10'], ['17:39'], 1],
        ['Sydney', '2026-12-21', ['05:41'], ['20:05'], 1],
        ['Tromsø', '2026-03-20', ['05:44'], ['18:01'], 1],
        // The sun grazes the horizon: two minutes.
        ['Tromsø', '2026-05-16', ['01:32'], [], 2],
        ['Tromsø', '2026-05-18', ['00:53'], ['00:28'], 2],
        ['Tromsø', '2026-07-27', ['01:29'], ['00:13', '23:59'], 2],
        ['Tromsø', '2026-06-21', [], [], 0],
        ['Tromsø', '2026-12-21', [], [], 0],
    ] as const)('in %s on %s are USNO’s', (place, date, rises, sets, minutes) => {
        const { zone } = PLACES[place];
        const start = startOfDay(Date.parse(`${date}T00:00Z`) / 86_400_000, zone);
        const minutesOf = (times: readonly number[]): number[] => times.map(at => (at - start) / MINUTE);
        const named = (times: readonly string[]): number[] =>
            times.map(time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
        const { rises: ownRises, sets: ownSets } = sunOf(place, date);

        for (const [own, theirs] of [
            [minutesOf(ownRises), named(rises)],
            [minutesOf(ownSets), named(sets)],
        ]) {
            expect(own).toHaveLength(theirs.length);
            own.forEach((minute, index) => expect(Math.abs(minute - theirs[index])).toBeLessThanOrEqual(minutes));
        }
    });

    it('lie where the sun crosses the horizon', () => {
        const { rises, sets } = sunOf('Berlin', '2026-09-04');

        for (const at of [rises[0], sets[0]]) {
            expect(sunHeight(at, PLACES.Berlin)).toBeCloseTo(HORIZON, 0);
        }
    });
});

describe('the light of a day', () => {
    it.each([
        ['Berlin', '2026-09-04', 13 * 60 + 26],
        // Midnight sun, and none at all.
        ['Tromsø', '2026-06-21', 24 * 60],
        ['Tromsø', '2026-12-21', 0],
        // Dark only from 00:28 to 00:53.
        ['Tromsø', '2026-05-18', 24 * 60 - 25],
    ] as const)('in %s on %s is all of its bright time', (place, date, minutes) => {
        expect(Math.abs(sunOf(place, date).light / MINUTE - minutes)).toBeLessThanOrEqual(3);
    });
});

describe('the height of the sun', () => {
    // USNO, „Celestial Navigation Data“: https://aa.usno.navy.mil/api/celnav?date=…&time=…&coords=…
    it.each([
        ['Berlin', '2026-09-04T11:05Z', 44.56],
        ['Sydney', '2026-12-21T01:00Z', 74.4],
        ['Tromsø', '2026-06-21T22:46Z', 3.09],
    ] as const)('in %s at %s is USNO’s', (place, at, height) => {
        expect(sunHeight(Date.parse(at), PLACES[place])).toBeCloseTo(height, 1);
    });
});

describe('the direction of the sun', () => {
    // USNO, „Celestial Navigation Data“ (Zn): https://aa.usno.navy.mil/api/celnav?date=…&time=…&coords=…, read on
    // 11 December 2026. Clockwise from north.
    it.each([
        ['Berlin', '2026-09-04T11:05Z', 179.85],
        ['Berlin', '2026-03-20T07:30Z', 118.26],
        ['Berlin', '2026-06-21T17:00Z', 283.25],
        ['Berlin', '2026-12-11T15:00Z', 232.95],
        ['Sydney', '2026-12-21T01:00Z', 51.46],
        ['Sydney', '2026-06-21T23:00Z', 42.6],
        ['Sydney', '2026-09-04T06:00Z', 292.89],
        ['Tromsø', '2026-03-20T10:00Z', 166.27],
        // The midnight sun, due north.
        ['Tromsø', '2026-06-21T22:46Z', 359.98],
    ] as const)('in %s at %s is USNO’s to half a degree', (place, at, azimuth) => {
        const off = ((sunAzimuth(Date.parse(at), PLACES[place]) - azimuth + 540) % 360) - 180;
        expect(Math.abs(off)).toBeLessThanOrEqual(0.5);
    });
});
