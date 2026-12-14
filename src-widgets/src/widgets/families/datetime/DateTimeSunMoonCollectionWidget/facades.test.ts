/**
 * The facades of the Kompass's house and which of them have sun: the sun above the horizon of the sun times, less
 * than 90° off a facade's outward normal; the house turned by the Hausdrehung, the direction its front faces.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/facades.test
 */
import { describe, expect, it } from 'vitest';

import { HORIZON } from '@/widgets/families/datetime/shared/sun';
import { compassPointOf, facadesOf, isSunlit } from './facades';

describe('a facade', () => {
    it.each([
        ['straight on', 180, 30, 180, true],
        ['just under 90° off', 269.99, 30, 180, true],
        ['exactly 90° off', 270, 30, 180, false],
        ['just over 90° off', 270.01, 30, 180, false],
        ['across north', 10, 30, 350, true],
        ['with the sun on the horizon', 180, HORIZON, 180, false],
        ['with the sun just above it', 180, HORIZON + 0.01, 180, true],
        ['with its centre under 0° but its edge above the horizon', 180, -0.5, 180, true],
        ['with the sun below it', 180, -5, 180, false],
    ])('%s', (_case, azimuth, height, normal, lit) => {
        expect(isSunlit(azimuth, height, normal)).toBe(lit);
    });
});

describe('the four facades of the house', () => {
    it('face front, right, back and left from the Hausdrehung, clockwise', () => {
        expect(facadesOf(200, 40, 180).map(facade => facade.normal)).toEqual([180, 270, 0, 90]);
        expect(facadesOf(200, 40, 315).map(facade => facade.normal)).toEqual([315, 45, 135, 225]);
    });

    it('have sun on at most the two that face it', () => {
        expect(facadesOf(200, 40, 180).map(facade => facade.lit)).toEqual([true, true, false, false]);
        expect(facadesOf(200, 40, 45).map(facade => facade.lit)).toEqual([false, true, true, false]);
        expect(facadesOf(180, 40, 180).map(facade => facade.lit)).toEqual([true, false, false, false]);
    });

    it('have none while the sun is below the horizon', () => {
        expect(facadesOf(200, -1, 180).some(facade => facade.lit)).toBe(false);
    });
});

describe('the point of the compass', () => {
    it.each([
        [0, 0],
        [22.4, 0],
        [22.5, 1],
        [90, 2],
        [200, 4],
        [337.4, 7],
        [337.5, 0],
        [359.9, 0],
    ])('of %s° is the %s-th of eight from north', (azimuth, point) => {
        expect(compassPointOf(azimuth)).toBe(point);
    });
});
