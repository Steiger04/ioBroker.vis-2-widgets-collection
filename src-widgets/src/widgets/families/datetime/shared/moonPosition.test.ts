/**
 * Where the moon stands, against the Jet Propulsion Laboratory (JPL) and the United States Naval Observatory (USNO):
 * JPL Horizons, https://ssd.jpl.nasa.gov/api/horizons.api (target 301, centre 500@399, quantities 20 and 31: distance
 * and apparent ecliptic longitude and latitude of date); USNO „Celestial Navigation Data“,
 * https://aa.usno.navy.mil/api/celnav?date=…&time=…&coords=… (Hc less the parallax in altitude, Zn). Both read on
 * 11 December 2026.
 *
 * @module widgets/families/datetime/shared/moonPosition.test
 */
import { describe, expect, it } from 'vitest';

import { moonEclipticOf, moonLightOf, moonPosition } from './moonPosition';

const PLACES = {
    Berlin: { latitude: 52.52, longitude: 13.405 },
    Sydney: { latitude: -33.87, longitude: 151.21 },
    Tromsø: { latitude: 69.65, longitude: 18.96 },
} as const;

/** How far apart two directions are, in degrees, either way round. */
const apart = (one: number, other: number): number => Math.abs(((one - other + 540) % 360) - 180);

describe('the moon on the ecliptic', () => {
    it.each([
        ['2026-03-20T07:30Z', 369_445.7, 16.18264, 3.17766],
        ['2026-03-20T10:00Z', 369_200.8, 17.67144, 3.28488],
        ['2026-06-21T17:00Z', 387_300.7, 177.90546, -2.23401],
        ['2026-09-04T11:05Z', 370_195.2, 73.72318, 5.11568],
        ['2026-12-11T15:00Z', 406_392.7, 287.67138, -2.88881],
    ] as const)('at %s is where JPL has it', (at, distance, longitude, latitude) => {
        const own = moonEclipticOf(Date.parse(at));

        expect(apart(own.longitude, longitude)).toBeLessThan(0.01);
        expect(Math.abs(own.latitude - latitude)).toBeLessThan(0.005);
        // The tables leave out terms below a kilometre: some tens of them.
        expect(Math.abs(own.distance - distance)).toBeLessThan(60);
    });
});

describe('the moon over a place', () => {
    it.each([
        ['Berlin', '2026-09-04T11:05Z', 19.6666, 288.737],
        ['Berlin', '2026-03-20T07:30Z', 18.6004, 100.4293],
        ['Berlin', '2026-06-21T17:00Z', 35.4891, 181.389],
        ['Berlin', '2026-12-11T15:00Z', 7.3842, 206.4897],
        ['Sydney', '2026-06-21T06:00Z', 48.672, 33.7849],
        ['Sydney', '2026-01-15T20:00Z', 42.8029, 98.5134],
        ['Tromsø', '2026-03-20T10:00Z', 26.7932, 148.4009],
    ] as const)('in %s at %s stands where USNO sees it, lowered by its parallax', (place, at, height, azimuth) => {
        const own = moonPosition(Date.parse(at), PLACES[place]);

        expect(Math.abs(own.height - height)).toBeLessThan(0.1);
        expect(apart(own.azimuth, azimuth)).toBeLessThan(0.2);
    });

    it('is nearer to a place it stands over than to the centre of the earth', () => {
        const at = Date.parse('2026-06-21T06:00Z');

        // About 48.7° high over Sydney: some 4,800 km of the earth's radius nearer.
        expect(moonEclipticOf(at).distance - moonPosition(at, PLACES.Sydney).distance).toBeGreaterThan(4_000);
    });
});

describe('the light of the moon', () => {
    // USNO, „Complete Sun and Moon Data for One Day“ (fracillum, at noon of the day in the zone):
    // https://aa.usno.navy.mil/api/rstt/oneday?date=…&coords=52.52,13.405&tz=2, read on 11 December 2026.
    it.each([
        ['2026-06-01T10:00Z', 99],
        ['2026-06-08T10:00Z', 50],
        ['2026-06-12T10:00Z', 11],
        ['2026-06-15T10:00Z', 0],
        ['2026-06-19T10:00Z', 24],
        ['2026-06-24T10:00Z', 74],
        ['2026-06-30T10:00Z', 100],
    ] as const)('at %s lights USNO’s share of its face', (at, percent) => {
        expect(Math.abs(moonLightOf(Date.parse(at)).lit * 100 - percent)).toBeLessThanOrEqual(1);
    });

    it.each([
        // USNO's new moons: 15 June 02:54 and 14 July 09:43 UTC.
        ['2026-06-15T02:54Z', 0],
        ['2026-06-27T02:54Z', 12],
        ['2026-07-14T09:00Z', 29.5],
    ] as const)('at %s is about as old as the days since the new moon', (at, days) => {
        const { age } = moonLightOf(Date.parse(at));

        // Counted by how far it is ahead of the sun, in mean days: up to about half a day off the days that passed.
        expect(Math.abs(((((age - days) % 29.53) + 29.53 + 14.765) % 29.53) - 14.765)).toBeLessThan(0.75);
    });

    it('waxes and wanes with its phase', () => {
        const first = moonLightOf(Date.parse('2026-06-21T21:55Z'));
        const last = moonLightOf(Date.parse('2026-07-07T19:29Z'));

        // USNO's first and last quarter: half of the face lit, a quarter and three quarters of the way round.
        expect([first.lit, last.lit].map(lit => Math.round(lit * 10))).toEqual([5, 5]);
        expect(first.phase).toBeCloseTo(0.25, 3);
        expect(last.phase).toBeCloseTo(0.75, 3);
    });
});
