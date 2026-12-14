/**
 * The Weckhimmel: what is written on it holds its contrast at every height of the sun (ADR-0124, ADR-0136 Nachtrag
 * 2026-12-13), it changes evenly, and it has its stars by night alone.
 *
 * @module widgets/families/datetime/shared/wakeSky.test
 */
import { describe, expect, it } from 'vitest';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { heightWithoutPlace, WAKE_PAPER, wakeSkyAt } from './wakeSky';

const HEIGHTS = Array.from({ length: 361 }, (_, index) => index / 2 - 90);

describe('the Weckhimmel', () => {
    it('holds white and the quiet label 4.5:1 down to the lowest text and on the land, at every height', () => {
        for (const height of HEIGHTS) {
            const { top, mid, ground } = wakeSkyAt(height);
            for (const surface of [top, mid, ground]) {
                expect(contrastOrThrow('#ffffff', surface), `${height}° on ${surface}`).toBeGreaterThanOrEqual(4.5);
                // What the parts are stepped against is at least as bright as the sky.
                expect(contrastOrThrow('#ffffff', surface)).toBeGreaterThanOrEqual(
                    contrastOrThrow('#ffffff', WAKE_PAPER) - 0.05,
                );
            }
        }
    });

    it('has the stars by night alone, clearer the darker it is', () => {
        expect(wakeSkyAt(-30).stars).toBe(1);
        expect(wakeSkyAt(-9).stars).toBeCloseTo(0.5);
        expect(wakeSkyAt(0).stars).toBe(0);
        expect(wakeSkyAt(50).stars).toBe(0);
    });

    it('stays as it is beyond its first and last height', () => {
        expect(wakeSkyAt(-60)).toEqual(wakeSkyAt(-18));
        expect(wakeSkyAt(85)).toEqual(wakeSkyAt(60));
    });

    it('lets the sun rise at six and set at eighteen where no place is known', () => {
        expect(heightWithoutPlace(6 * 60)).toBeCloseTo(0);
        expect(heightWithoutPlace(18 * 60)).toBeCloseTo(0);
        expect(heightWithoutPlace(12 * 60)).toBe(45);
        expect(heightWithoutPlace(0)).toBe(-45);
    });
});
