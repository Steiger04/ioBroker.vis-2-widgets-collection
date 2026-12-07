/**
 * What a row of the Zeitpunkte needs in the plan: with a Fortschritt set up, every row holds it under the value.
 *
 * @module DateTimePointsCollectionWidget/pointsPlan.test
 */
import { describe, expect, it } from 'vitest';

import { pointsList } from './pointsPlan';

describe('a row of the Zeitpunkte with a Fortschritt set up', () => {
    const need = (progress: boolean, scale: number): { width: number; height: number } =>
        pointsList(1, false, 9, { progress }).rowNeed('raster', {}, scale, 24);

    it('holds 4 px of track and a gap of 4 px under the value at Maßstab 1', () => {
        expect(need(true, 1).height - need(false, 1).height).toBeCloseTo(8);
        expect(need(true, 1).width).toBe(need(false, 1).width);
    });

    it('never lets the track fall below 3 px', () => {
        expect(need(true, 0.5).height - need(false, 0.5).height).toBeCloseTo(5);
    });
});
