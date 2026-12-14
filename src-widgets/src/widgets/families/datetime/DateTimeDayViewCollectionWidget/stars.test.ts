/**
 * The brightest stars over a place. The references are geometry, not a second calculation: the pole star stands as
 * high as the latitude, and a star culminates at 90° − |latitude − declination| in the south where its declination
 * is below the latitude, in the north where it is above.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/stars.test
 */
import { describe, expect, it } from 'vitest';

import { BRIGHT_STARS, starPlace, starsOver } from './stars';

const BERLIN = { latitude: 52.52, longitude: 13.405 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };

/** How far apart two directions are, in degrees, either way round. */
const apart = (one: number, other: number): number => Math.abs(((one - other + 540) % 360) - 180);

/** The star nearest to a place in the catalogue, by its J2000 ascension and declination. */
const starAt = (ascension: number, declination: number): (typeof BRIGHT_STARS)[number] =>
    BRIGHT_STARS.find(
        star => Math.abs(star.ascension - ascension) < 0.5 && Math.abs(star.declination - declination) < 0.5,
    )!;

const SIRIUS = starAt(101.29, -16.72);
const POLARIS = starAt(37.95, 89.26);

/** Where a star stands highest during a night, sampled every two minutes. */
function culmination(
    star: (typeof BRIGHT_STARS)[number],
    from: string,
    place: typeof BERLIN,
): { height: number; azimuth: number } {
    let best = { height: -90, azimuth: 0 };
    for (let at = Date.parse(from); at < Date.parse(from) + 12 * 3_600_000; at += 120_000) {
        const seen = starPlace(star, at, place);
        if (seen.height > best.height) {
            best = seen;
        }
    }
    return best;
}

describe('where a star stands', () => {
    it.each(['2026-01-01T00:00Z', '2026-06-21T12:00Z', '2026-09-04T21:30Z'])(
        'the pole star stands as high as Berlin lies north at %s',
        at => {
            const { height, azimuth } = starPlace(POLARIS, Date.parse(at), BERLIN);

            expect(Math.abs(height - BERLIN.latitude)).toBeLessThan(1);
            expect(apart(azimuth, 0)).toBeLessThan(1.5);
        },
    );

    it('Sirius culminates low in the south of Berlin and high in the north of Sydney', () => {
        const berlin = culmination(SIRIUS, '2026-01-01T18:00Z', BERLIN);
        const sydney = culmination(SIRIUS, '2026-01-01T09:00Z', SYDNEY);

        expect(Math.abs(berlin.height - (90 - (BERLIN.latitude + 16.75)))).toBeLessThan(0.3);
        expect(apart(berlin.azimuth, 180)).toBeLessThan(2);
        expect(Math.abs(sydney.height - (90 - Math.abs(SYDNEY.latitude - -16.75)))).toBeLessThan(0.3);
        expect(apart(sydney.azimuth, 0)).toBeLessThan(2);
    });

    it('the pole star is under the horizon of Sydney', () => {
        expect(starPlace(POLARIS, Date.parse('2026-01-01T12:00Z'), SYDNEY).height).toBeLessThan(0);
    });
});

describe('the stars that show', () => {
    /** Sirius at its culmination over Berlin in the night to 1 January 2026, about 00:10 CET. */
    const MIDNIGHT = Date.parse('2026-01-01T23:06Z') - 24 * 3_600_000;

    it('are none by day and in the dusk', () => {
        expect(starsOver(MIDNIGHT, BERLIN, 20)).toEqual([]);
        expect(starsOver(MIDNIGHT, BERLIN, -1)).toEqual([]);
    });

    it('are only those over the horizon, Sirius among them in a dark night', () => {
        const shown = starsOver(MIDNIGHT, BERLIN, -40);

        expect(shown.length).toBeGreaterThan(10);
        expect(shown.every(({ height }) => height > 0)).toBe(true);
        expect(shown.find(({ magnitude }) => magnitude === SIRIUS.magnitude)?.height).toBeCloseTo(20.8, 0);
    });

    it('grow in number as the sky darkens', () => {
        const count = (sun: number): number => starsOver(MIDNIGHT, BERLIN, sun).length;

        expect(count(-7)).toBeGreaterThan(0);
        expect(count(-7)).toBeLessThan(count(-11));
        expect(count(-11)).toBeLessThan(count(-18));
    });
});
