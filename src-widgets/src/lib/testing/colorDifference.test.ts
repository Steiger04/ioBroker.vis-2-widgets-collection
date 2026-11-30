/**
 * The CIEDE2000 helper against the published test data of Sharma, Wu and Dalal (2005).
 *
 * @module lib/testing/colorDifference.test
 */
import { describe, expect, it } from 'vitest';

import { deltaE2000, labOf, type Lab } from './colorDifference';

describe('deltaE2000', () => {
    it.each<[Lab, Lab, number]>([
        [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
        [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0],
        [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
        [[50, 2.5, 0], [73, 25, -18], 27.1492],
        [[50, 2.5, 0], [61, -5, 29], 22.8977],
        [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
        [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373],
        [[90.8027, -2.0831, 1.441], [91.1528, -1.6435, 0.0447], 1.4441],
    ])('%j to %j is %d', (first, second, expected) => {
        expect(deltaE2000(first, second)).toBeCloseTo(expected, 4);
    });

    it('reads sRGB white and black as CIELAB 100 and 0', () => {
        expect(labOf('#ffffff')[0]).toBeCloseTo(100, 2);
        expect(labOf('#000000')).toEqual([0, 0, 0]);
    });
});
