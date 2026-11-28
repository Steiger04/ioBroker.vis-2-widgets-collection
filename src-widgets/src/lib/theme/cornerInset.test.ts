/**
 * The Eckeneinzug rule (ADR-0125) — pure, without DOM.
 *
 * @module lib/theme/cornerInset.test
 * @remarks
 * Expected values are worked examples of the geometric bound r·(1 − 1/√2) ≈ 0.2929·r, counted
 * above the vis-2 radius: 96 over 10 → 86 · 0.2929 ≈ 25.19 px; 24 over 10 → 14 · 0.2929 ≈ 4.10 px;
 * 96 over 4 → 92 · 0.2929 ≈ 26.95 px. On a small surface the browser scales the corners down (CSS:
 * no side carries more than its length): 376 × 36 with 96/0/96/0 → f = 36 / 96 = 0.375, drawn
 * radius 36 → 26 · 0.2929 ≈ 7.62 px.
 */

import { describe, expect, it } from 'vitest';

import { cornerInset, insetPadding, lineInset, sideBySide, type CornerGeometry, type Sides } from './cornerInset';

/** A rounded surface that paints (the card). */
const ROUND = { paints: true, square: false } as const;

/** Theme-Ecken on a modernDark host (vis-2 radius 10 px). */
const on10 = (corners: CornerGeometry['corners']): CornerGeometry => ({ corners, baseRadius: 10 });

const all = (value: number): CornerGeometry['corners'] => ({
    topLeft: value,
    topRight: value,
    bottomRight: value,
    bottomLeft: value,
});

/** Asserts each side to two decimals. */
const expectSides = (actual: Sides, expected: Sides): void => {
    expect(actual.top).toBeCloseTo(expected.top, 2);
    expect(actual.right).toBeCloseTo(expected.right, 2);
    expect(actual.bottom).toBeCloseTo(expected.bottom, 2);
    expect(actual.left).toBeCloseTo(expected.left, 2);
};

const NONE: Sides = { top: 0, right: 0, bottom: 0, left: 0 };

describe('cornerInset — the total inset per side (ADR-0125)', () => {
    it('is 0 on every side without Theme-Ecken', () => {
        expect(cornerInset(undefined, ROUND).total).toStrictEqual(NONE);
    });

    it('is 0 with the corners at the vis-2 radius, and below it', () => {
        expectSides(cornerInset(on10(all(10)), ROUND).total, NONE);
        expectSides(cornerInset(on10(all(4)), ROUND).total, NONE);
    });

    it('counts a missing single corner as 4 px — no inset on its sides', () => {
        // Only the top-left corner is set: the other three count as 4 px, under the vis-2 radius.
        expectSides(cornerInset(on10({ topLeft: 96 }), ROUND).total, { top: 25.19, right: 0, bottom: 0, left: 25.19 });
        expectSides(cornerInset({ corners: {}, baseRadius: 4 }, ROUND).total, NONE);
    });

    it('insets 24 px corners by the part above the vis-2 radius', () => {
        expectSides(cornerInset(on10(all(24)), ROUND).total, { top: 4.1, right: 4.1, bottom: 4.1, left: 4.1 });
    });

    it('insets 96 px corners by about 25 px over a 10 px vis-2 radius', () => {
        expectSides(cornerInset(on10(all(96)), ROUND).total, { top: 25.19, right: 25.19, bottom: 25.19, left: 25.19 });
    });

    it('96/0: every side borders one round corner and keeps its inset', () => {
        const corners = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };

        expectSides(cornerInset(on10(corners), ROUND).total, { top: 25.19, right: 25.19, bottom: 25.19, left: 25.19 });
    });

    it('insets only the sides of round corners, each side the larger of its two corners', () => {
        const corners = { topLeft: 96, topRight: 24, bottomRight: 0, bottomLeft: 0 };

        expectSides(cornerInset(on10(corners), ROUND).total, { top: 25.19, right: 4.1, bottom: 0, left: 25.19 });
    });

    it('is 0 on a surface that paints nothing', () => {
        expect(cornerInset(on10(all(96)), { paints: false, square: false }).total).toStrictEqual(NONE);
    });

    it('is 0 on a square surface', () => {
        expect(cornerInset(on10(all(96)), { paints: true, square: true }).total).toStrictEqual(NONE);
    });

    it('counts spacing already held there: the larger of the two, never the sum', () => {
        expectSides(cornerInset(on10(all(96)), ROUND, 8).total, {
            top: 25.19,
            right: 25.19,
            bottom: 25.19,
            left: 25.19,
        });
        expectSides(cornerInset(on10(all(96)), ROUND, 30).total, { top: 30, right: 30, bottom: 30, left: 30 });
        expectSides(cornerInset(on10({ topLeft: 96 }), ROUND, { top: 0, right: 12, bottom: 0, left: 40 }).total, {
            top: 25.19,
            right: 12,
            bottom: 0,
            left: 40,
        });
    });

    it('holds spacing on a surface without an inset as it is', () => {
        expect(cornerInset(undefined, ROUND, 8).total).toStrictEqual({ top: 8, right: 8, bottom: 8, left: 8 });
    });

    it('counts the radius the browser draws on a small surface (CSS corner scaling)', () => {
        const corners = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };
        const surface = { ...ROUND, size: { width: 376, height: 36 } };

        expectSides(cornerInset(on10(corners), surface).total, { top: 7.62, right: 7.62, bottom: 7.62, left: 7.62 });
    });

    it('a surface large enough for its corners keeps the full inset', () => {
        const surface = { ...ROUND, size: { width: 480, height: 192 } };

        expectSides(cornerInset(on10(all(96)), surface).total, {
            top: 25.19,
            right: 25.19,
            bottom: 25.19,
            left: 25.19,
        });
    });

    it('never asks for more padding than the surface has', () => {
        // 96 all round on 40 × 40: f = 40 / 192, drawn radius 20 → 10 · 0.2929 ≈ 2.93 px.
        const inset = cornerInset(on10(all(96)), { ...ROUND, size: { width: 40, height: 40 } }).total;

        expectSides(inset, { top: 2.93, right: 2.93, bottom: 2.93, left: 2.93 });
    });

    it('grows continuously: no jump between small steps of the corner', () => {
        const at = (radius: number): number => cornerInset(on10(all(radius)), ROUND).total.top;

        // Just above the vis-2 radius it starts from 0, not from a threshold.
        expect(at(10.5)).toBeCloseTo(0.15, 2);
        for (let radius = 0; radius < 96; radius += 0.5) {
            expect(Math.abs(at(radius + 0.5) - at(radius))).toBeLessThanOrEqual(0.15);
        }
    });
});

describe('cornerInset — the inset per corner (ADR-0125 no. 5)', () => {
    it('gives each corner its own inset: 96/0 insets only the round corners', () => {
        const { corners } = cornerInset(on10({ topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 }), ROUND);

        expect(corners.topLeft).toBeCloseTo(25.19, 2);
        expect(corners.topRight).toBe(0);
        expect(corners.bottomRight).toBeCloseTo(25.19, 2);
        expect(corners.bottomLeft).toBe(0);
    });

    it('counts the radius the browser draws on a small surface', () => {
        const { corners } = cornerInset(on10({ topLeft: 0, topRight: 96, bottomRight: 0, bottomLeft: 96 }), {
            ...ROUND,
            size: { width: 376, height: 36 },
        });

        expect(corners.topRight).toBeCloseTo(7.62, 2);
        expect(corners.topLeft).toBe(0);
    });

    it.each([
        ['without Theme-Ecken', undefined, ROUND],
        ['on a surface that paints nothing', on10(all(96)), { paints: false, square: false }],
        ['on a square surface', on10(all(96)), { paints: true, square: true }],
    ])('is 0 at every corner %s', (_case, geometry, surface) => {
        expect(cornerInset(geometry, surface).corners).toStrictEqual({
            topLeft: 0,
            topRight: 0,
            bottomRight: 0,
            bottomLeft: 0,
        });
    });
});

describe('insetPadding (ADR-0125)', () => {
    it('writes the inset as a CSS padding, top right bottom left', () => {
        expect(insetPadding({ top: 25.5, right: 0, bottom: 4, left: 1 })).toBe('25.5px 0px 4px 1px');
    });

    it('is undefined without any inset, so the surface keeps its own padding', () => {
        expect(insetPadding(NONE)).toBeUndefined();
    });
});

describe('cornerInset — what a surface adds beyond held spacing (ADR-0125 no. 3)', () => {
    it('adds per side only what the inset asks beyond the spacing the contents keep — never the sum', () => {
        // 96 over 10 → 25.19 px; kept 16 at the top, 8 elsewhere (MUI's dialog title and actions).
        expectSides(cornerInset(on10(all(96)), ROUND, { top: 16, right: 8, bottom: 8, left: 8 }).beyond, {
            top: 9.19,
            right: 17.19,
            bottom: 17.19,
            left: 17.19,
        });
    });

    it('adds nothing where the contents keep more than the inset, and nothing without Theme-Ecken', () => {
        expectSides(cornerInset(on10(all(96)), ROUND, 30).beyond, NONE);
        expectSides(cornerInset(undefined, ROUND, 8).beyond, NONE);
        expectSides(cornerInset(on10(all(96)), { paints: true, square: true }, 8).beyond, NONE);
    });

    it('held spacing plus what the surface adds is the total on every side', () => {
        // 96 top left only, kept 0 / 12 / 0 / 40: total 25.19 / 12 / 0 / 40, added 25.19 / 0 / 0 / 0.
        const held = { top: 0, right: 12, bottom: 0, left: 40 };
        const { total, beyond } = cornerInset(on10({ topLeft: 96 }), ROUND, held);

        expectSides(beyond, { top: 25.19, right: 0, bottom: 0, left: 0 });
        expectSides(total, { top: 25.19, right: 12, bottom: 0, left: 40 });
    });
});

describe('sideBySide — an inset already decided next to held spacing (ADR-0125 no. 10)', () => {
    it('the larger of the two applies per side, never the sum', () => {
        // The Inhaltsabstand 16 next to a frame inset of 25.19 / 0 / 4.1 / 30.
        const { total, beyond } = sideBySide(16, { top: 25.19, right: 0, bottom: 4.1, left: 30 });

        expectSides(total, { top: 25.19, right: 16, bottom: 16, left: 30 });
        expectSides(beyond, { top: 0, right: 16, bottom: 11.9, left: 0 });
    });

    it('a spacing per side against one value for all sides', () => {
        const { total, beyond } = sideBySide({ top: 25.19, right: 4.1, bottom: 0, left: 8 }, 8);

        expectSides(total, { top: 25.19, right: 8, bottom: 8, left: 8 });
        expectSides(beyond, { top: 17.19, right: 0, bottom: 0, left: 0 });
    });

    it('adds nothing next to no held spacing beyond the spacing itself', () => {
        expectSides(sideBySide(0, 0).beyond, NONE);
        expectSides(sideBySide(12, 0).beyond, { top: 12, right: 12, bottom: 12, left: 12 });
    });
});

describe('lineInset — where a frame line keeps its ends (ADR-0125 no. 5)', () => {
    // RadioGroup/Select 400 × 100 in its card, vis-2 radius 10, 96/0/96/0: the Rahmenfläche measures
    // 392 × 92, the browser draws its round corners at 92 px (f = 92 / 96). Own corner: 82 · 0.2929
    // ≈ 24.02 px. A 20 px line 24.02 px from its edge lies 92 − 44.02 = 47.98 px from the other edge,
    // inside the 92 px arc of the corner there, which reaches 92 − √(92² − 44.02²) ≈ 11.21 px in.

    /** The Rahmenfläche of a 400 × 100 widget in its card. */
    const FRAME_400_100 = { ...ROUND, size: { width: 392, height: 92 } };

    /** Asserts both ends to two decimals. */
    const expectEnds = (actual: { left: number; right: number }, left: number, right: number): void => {
        expect(actual.left).toBeCloseTo(left, 2);
        expect(actual.right).toBeCloseTo(right, 2);
    };

    const CORNERS_96_0 = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };

    it('a footer keeps out of the arc of the opposite corner that reaches its height', () => {
        expectEnds(lineInset(on10(CORNERS_96_0), FRAME_400_100, { top: 47.98, bottom: 24.02 }), 11.21, 24.02);
    });

    it('a header likewise, mirrored', () => {
        expectEnds(lineInset(on10(CORNERS_96_0), FRAME_400_100, { top: 24.02, bottom: 47.98 }), 24.02, 11.21);
    });

    it('a line beyond the reach of the opposite arc keeps only its own corner', () => {
        // 392 × 300: nothing scales, the footer lies 300 − 25.19 − 20 ≈ 254.8 px below the top.
        const tall = { ...ROUND, size: { width: 392, height: 300 } };

        expectEnds(lineInset(on10(CORNERS_96_0), tall, { top: 254.81, bottom: 25.19 }), 0, 25.19);
    });

    it('counts only its own corners while the distance to the other edge is unknown', () => {
        expectEnds(lineInset(on10(CORNERS_96_0), ROUND, { bottom: 25.19 }), 0, 25.19);
    });

    it('lets go of the opposite arc continuously as the line moves out of its reach', () => {
        const near = lineInset(on10(CORNERS_96_0), FRAME_400_100, { top: 91.5, bottom: 24.02 });
        const out = lineInset(on10(CORNERS_96_0), FRAME_400_100, { top: 92, bottom: 24.02 });

        expect(out.left).toBe(0);
        expect(near.left).toBeLessThan(0.01);
    });

    it('keeps nothing without Theme-Ecken, nor on a surface that paints nothing', () => {
        expectEnds(lineInset(undefined, FRAME_400_100, { top: 4, bottom: 68 }), 0, 0);
        expectEnds(lineInset(on10(CORNERS_96_0), { ...FRAME_400_100, paints: false }, { top: 4, bottom: 68 }), 0, 0);
    });
});
