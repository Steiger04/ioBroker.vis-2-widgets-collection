/**
 * The paths of the sun over the year in the Kompass.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/compassYear.test
 */
import { describe, expect, it } from 'vitest';

import { yearPathsOf } from './compassFacts';

const BERLIN = { latitude: 52.52, longitude: 13.405 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };

/** The highest place of a path. */
const highestOf = (path: ReturnType<typeof yearPathsOf>[number]): { azimuth: number; height: number } =>
    path.reduce((best, place) => (place.height > best.height ? place : best));

describe('the paths of the sun over the year', () => {
    it('go from the winter solstice to the summer solstice, highest in the south', () => {
        const paths = yearPathsOf(BERLIN);
        const highest = paths.map(highestOf);

        expect(paths).toHaveLength(9);
        // 90° − latitude ∓ 23.44°.
        expect(highest[0].height).toBeCloseTo(14.04, 1);
        expect(highest[8].height).toBeCloseTo(60.92, 1);
        expect(highest.every(({ azimuth }) => Math.abs(azimuth - 180) < 0.01)).toBe(true);
        // In the middle of the half year from due east to due west.
        expect(paths[4][0].azimuth).toBeCloseTo(90, 1);
        expect(paths[4].at(-1)!.azimuth).toBeCloseTo(270, 1);
    });

    it('stand in the north from Sydney', () => {
        for (const { azimuth } of yearPathsOf(SYDNEY).map(highestOf)) {
            expect(Math.min(azimuth, 360 - azimuth)).toBeLessThan(0.01);
        }
    });

    it('leave out the days without a sun, and go all round with the midnight sun', () => {
        const paths = yearPathsOf({ latitude: 78.22, longitude: 15.65 });

        expect(paths.length).toBeLessThan(9);
        expect(Math.min(...paths.at(-1)!.map(({ height }) => height))).toBeGreaterThan(10);
        expect(() => yearPathsOf({ latitude: 90, longitude: 0 })).not.toThrow();
    });
});
