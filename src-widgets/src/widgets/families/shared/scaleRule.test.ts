/**
 * The Maßstab rule at its interface (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“ Nr. 1, 2).
 *
 * @module widgets/families/shared/scaleRule.test
 * @remarks
 * Pinned: the bounds (at most 2.0; ± keep 40 px, no text below 11 px), the least Maßstab a design
 * allows by them and by a least control edge a type names (Nachtrag 2026-12-07, e.g. 44 px), the damped
 * head (1 at the design, about 1.3 at 2.0) and design measures at a factor, and the largest Maßstab at
 * which an arrangement fits its box.
 */
import { describe, expect, it } from 'vitest';

import { fittingScale, headScale, leastScale, SCALE_BOUNDS, scaled } from './scaleRule';

describe('scaleRule: bounds', () => {
    it('allows at most 2.0, ± of at least 40 px and no text below 11 px', () => {
        expect(SCALE_BOUNDS).toEqual({ max: 2, minControl: 40, minText: 11 });
    });

    it.each([
        // ± 52 px reach 40 px at 0.77; 12 px of text reach 11 px only at 0.92.
        ['the smallest text binds', { controls: [52], texts: [12, 16] }, 11 / 12],
        // The tile's ± 44 px reach 40 px at 0.91; 19 px of text 11 px at 0.58.
        ['the smallest control binds', { controls: [52, 44], texts: [19] }, 40 / 44],
        ['a design without controls', { controls: [], texts: [22] }, 0.5],
    ])('gives the least Maßstab where %s', (_case, design, least) => {
        expect(leastScale(design)).toBeCloseTo(least, 6);
    });

    it('lets a damped text bound the Maßstab only where its damped size falls below 11 px', () => {
        // 12.5 px damped reach 11 px where headScale = 0.88: at 0.88^(1 / 0.3785) = 0.713.
        expect(leastScale({ controls: [], texts: [], damped: [12.5] })).toBeCloseTo(0.713, 3);
        expect(headScale(leastScale({ controls: [], texts: [], damped: [12.5] })) * 12.5).toBeCloseTo(11, 6);
        // ± 52 px bind at 0.769 above it.
        expect(leastScale({ controls: [52], texts: [], damped: [12.5, 19] })).toBeCloseTo(40 / 52, 6);
    });

    it('never asks more than the design itself while it holds the bounds', () => {
        expect(leastScale({ controls: [40], texts: [11] })).toBe(1);
    });

    it.each([
        // ± 52 px reach 44 px at 0.846, above the 0.769 of the shared 40 px; 19 px of text 11 px at 0.579.
        ['the control binds', { controls: [52, 60], texts: [19] }, 44 / 52],
        // 12 px of text reach 11 px at 0.917; ± 60 px reach 44 px at 0.733.
        ['a text still binds', { controls: [60], texts: [12] }, 11 / 12],
    ])('takes a least control edge of a type: 44 px, where %s', (_case, design, least) => {
        expect(leastScale(design, 44)).toBeCloseTo(least, 6);
    });

    it('never draws a control below a least edge of 44 px', () => {
        const design = { controls: [52, 47, 70], texts: [13], damped: [12.5] };
        const least = leastScale(design, 44);

        expect(Math.min(...design.controls) * least).toBeGreaterThanOrEqual(44 - 1e-9);
        expect(Math.min(...design.controls) * leastScale(design)).toBeLessThan(44);
    });
});

describe('scaleRule: the damped head', () => {
    it.each([
        [1, 1],
        [2, 1.3],
    ])('draws the head at Maßstab %d with %d', (scale, head) => {
        expect(headScale(scale)).toBeCloseTo(head, 6);
    });

    it('grows and shrinks less than the Maßstab, in the same direction', () => {
        expect(headScale(1.5)).toBeGreaterThan(1);
        expect(headScale(1.5)).toBeLessThan(1.5);
        expect(headScale(0.8)).toBeLessThan(1);
        expect(headScale(0.8)).toBeGreaterThan(0.8);
    });
});

describe('scaleRule: design measures at a factor', () => {
    it('keeps the design at 1 and multiplies every measure otherwise', () => {
        const design = { height: 44, font: 13.5, gapUnits: 1 };

        expect(scaled(design, 1)).toEqual(design);
        expect(scaled(design, 1.5)).toEqual({ height: 66, font: 20.25, gapUnits: 1.5 });
    });
});

describe('scaleRule: the Maßstab that fills the box', () => {
    it('finds the largest Maßstab at which a part fits, to a thousandth', () => {
        // A part 100 px wide at the design in a box of 137 px.
        expect(fittingScale(scale => 100 * scale <= 137)).toBe(1.37);
        expect(fittingScale(scale => 300 * scale <= 100)).toBe(0.333);
    });

    it('stops at the upper bound of 2.0', () => {
        expect(fittingScale(scale => 100 * scale <= 900)).toBe(2);
    });

    it.each([
        // Parts 100 px wide at the design.
        ['a lower one, where the box holds more', 1.1, 900, 1.1],
        ['a higher one, where the box holds more', 3, 900, 3],
        ['none: the box alone bounds it', Infinity, 1920, 19.2],
        ['none, in a box below the design', Infinity, 37, 0.37],
    ])('takes the upper bound of a type: %s', (_case, max, width, scale) => {
        expect(fittingScale(at => 100 * at <= width, max)).toBe(scale);
    });

    it('ends without an upper bound even for a part that does not grow', () => {
        expect(Number.isFinite(fittingScale(() => true, Infinity))).toBe(true);
    });

    it('gives 0 when not even the smallest Maßstab fits', () => {
        expect(fittingScale(() => false)).toBe(0);
    });
});
