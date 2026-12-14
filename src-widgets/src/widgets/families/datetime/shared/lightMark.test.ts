/**
 * The colours of the Jetzt-Marke on a drawn day.
 *
 * @module widgets/families/datetime/shared/lightMark.test
 */
import { describe, expect, it } from 'vitest';

import { rgbOf } from '@/widgets/families/shared/colorStepping';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { lightMarkOf } from './lightMark';

describe('the mark of „now“', () => {
    it('has a light core in a dark edge at every height: one stands out from whatever lies beneath', () => {
        for (const height of [undefined, -60, -5, 0, 3, 14, 60]) {
            const { core, edge } = lightMarkOf(height);
            expect([height, contrastOrThrow(core, edge) > 9]).toEqual([height, true]);
        }
    });

    it('shines warm by day and cool at night, and not at all without a sun', () => {
        const warmth = (height: number): number => {
            const [r, , b] = rgbOf(lightMarkOf(height).light(1));
            return r - b;
        };
        expect(warmth(30)).toBeGreaterThan(100);
        expect(warmth(1)).toBeGreaterThan(100);
        expect(warmth(-20)).toBeLessThan(-50);
        expect(lightMarkOf(undefined).light(1)).toBe('transparent');
    });
});
