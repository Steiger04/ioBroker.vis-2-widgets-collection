/**
 * The Rahmen-Geometrie (ADR-0125, addendum "closing architecture review" no. 3) — pure, without DOM.
 *
 * @module components/frameGeometry.test
 * @remarks
 * Expected values are worked examples of the geometric bound r·(1 − 1/√2) ≈ 0.2929·r over a vis-2
 * radius of 4 px (the preview host's): 96 → 92 · 0.2929 ≈ 26.95 px, 24 → 20 · 0.2929 ≈ 5.86 px,
 * 12 → 8 · 0.2929 ≈ 2.34 px. The spacing unit is 8 px, so padding 1 is 8 px and header and footer
 * sit half of it, 4 px, from the edge without Theme-Ecken.
 *
 * The standard frame: a widget 600 × 300 in its card — Rahmenfläche 600 × 300, header and footer
 * 20 px high, the Inhaltsfläche's slot 584 × 200. No corner up to 96 px is scaled down there (each
 * side carries at most 192 px of radius). It is twice as wide as high: a line with one round end
 * (96/0) takes its Linienlage near its edge there, one with two round ends (24 rundum) keeps the
 * Eckeneinzug on both axes.
 */

import { describe, expect, it } from 'vitest';

import frameGeometry, { type FrameGeometryInput, type LinePlace, type SurfacePaint } from './frameGeometry';
import type { CornerGeometry, Sides } from '../lib/theme/cornerInset';

/** Theme-Ecken over the preview host's 4 px vis-2 radius. */
const on4 = (corners: CornerGeometry['corners']): CornerGeometry => ({ corners, baseRadius: 4 });

const all = (value: number): CornerGeometry['corners'] => ({
    topLeft: value,
    topRight: value,
    bottomRight: value,
    bottomLeft: value,
});

/** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
const CORNERS_96_0 = on4({ topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 });

/** What the card paints: MUI's paper colour and shadow. */
const CARD: SurfacePaint = { background: undefined, elevation: 1, outlined: false };

/** A surface that paints nothing. */
const INVISIBLE: SurfacePaint = { background: 'transparent', elevation: 0, outlined: false };

/** The standard frame (see the module remarks) under the given Theme-Ecken, with overrides. */
const frameOf = (
    geometry: CornerGeometry | undefined,
    overrides: Partial<FrameGeometryInput> = {},
): ReturnType<typeof frameGeometry> =>
    frameGeometry({
        geometry,
        paddingPx: 8,
        frame: { size: { width: 600, height: 300 }, paint: CARD },
        slot: { width: 584, height: 200 },
        content: { paint: { background: undefined, elevation: 0, outlined: false } },
        header: { shown: true, height: 20 },
        footer: { shown: true, height: 20 },
        settings: { basePadding: 1 },
        ...overrides,
    });

/** Asserts each side to two decimals. */
const expectSides = (actual: Sides, [top, right, bottom, left]: [number, number, number, number]): void => {
    expect(actual.top).toBeCloseTo(top, 2);
    expect(actual.right).toBeCloseTo(right, 2);
    expect(actual.bottom).toBeCloseTo(bottom, 2);
    expect(actual.left).toBeCloseTo(left, 2);
};

/** Asserts a line's place to one decimal. */
const expectPlace = (actual: LinePlace | undefined, [edge, left, right]: [number, number, number]): void => {
    expect(actual).toBeDefined();
    expect(actual!.edge).toBeCloseTo(edge, 1);
    expect(actual!.left).toBeCloseTo(left, 1);
    expect(actual!.right).toBeCloseTo(right, 1);
};

const NONE: [number, number, number, number] = [0, 0, 0, 0];

describe('frameGeometry — without Theme-Ecken nothing moves', () => {
    it('keeps both surfaces round, the lines at their place, no inset, no padding, the icon at its corner', () => {
        const frame = frameOf(undefined);

        expect(frame.frame.square).toBe(false);
        expect(frame.content.square).toBe(false);
        expect(frame.header).toBeUndefined();
        expect(frame.footer).toBeUndefined();
        expectSides(frame.content.inset, NONE);
        expect(frame.content.padding).toBeUndefined();
        expect(frame.iconInset).toBe(0);
    });

    it('corners at the vis-2 radius change nothing', () => {
        const frame = frameOf(on4(all(4)));

        expect(frame.header).toBeUndefined();
        expectSides(frame.content.inset, NONE);
        expect(frame.content.padding).toBeUndefined();
    });

    it('returns the paint it was given — the frame draws its surfaces from it', () => {
        const contentPaint: SurfacePaint = { background: '#aa0000', elevation: 2, outlined: true };
        const frame = frameOf(undefined, { content: { paint: contentPaint } });

        expect(frame.frame.paint).toStrictEqual(CARD);
        expect(frame.content.paint).toStrictEqual(contentPaint);
    });

    it('padding 0 squares the Inhaltsfläche, as without Theme-Ecken before', () => {
        expect(frameOf(undefined, { settings: { basePadding: 0 }, paddingPx: 0 }).content.square).toBe(true);
    });
});

describe('frameGeometry — the contents’ Eckeneinzug', () => {
    it('96 on all four corners: 26.95 px per side, the Inhaltsfläche’s padding with it', () => {
        const { content } = frameOf(on4(all(96)));

        expectSides(content.inset, [26.95, 26.95, 26.95, 26.95]);
        expectSides(content.padding!, [26.95, 26.95, 26.95, 26.95]);
    });

    it('96/0: every side has one round corner, 26.95 px each', () => {
        expectSides(frameOf(CORNERS_96_0).content.inset, [26.95, 26.95, 26.95, 26.95]);
    });

    it('24: 5.86 px per side', () => {
        expectSides(frameOf(on4(all(24))).content.inset, [5.86, 5.86, 5.86, 5.86]);
    });

    it('a single round corner insets only its two sides (a missing corner counts as 4 px)', () => {
        expectSides(frameOf(on4({ topLeft: 96 })).content.inset, [26.95, 0, 0, 26.95]);
    });

    it('a small surface counts the corners the browser draws: the padding stays inside the surface', () => {
        // RadioGroup 400 × 100 in its card, header 20 px, no footer: Rahmenfläche 392 × 92, slot
        // 376 × 36. Inhaltsfläche: f = 36 / 96, drawn radius 36 → 32 · 0.2929 ≈ 9.37 px per side.
        // Rahmenfläche: f = 92 / 96, drawn radius 92 → 88 · 0.2929 ≈ 25.77 px; the padding holds 8 px
        // on the sides and below → 17.77 px remain; on top the header and its drop hold more.
        const { content } = frameOf(CORNERS_96_0, {
            frame: { size: { width: 392, height: 92 }, paint: CARD },
            slot: { width: 376, height: 36 },
            footer: { shown: false },
        });

        expectSides(content.inset, [9.37, 17.77, 17.77, 17.77]);
        expect(content.padding!.top + content.padding!.bottom).toBeLessThan(36);
    });

    it('padding 0: the square Inhaltsfläche keeps the Eckeneinzug of the round Rahmenfläche', () => {
        const frame = frameOf(CORNERS_96_0, {
            settings: { basePadding: 0 },
            paddingPx: 0,
            header: { shown: false },
            footer: { shown: false },
        });

        expect(frame.frame.square).toBe(false);
        expect(frame.content.square).toBe(true);
        expectSides(frame.content.inset, [26.95, 26.95, 26.95, 26.95]);
    });

    it('padding 0: a header line in its Eckeneinzug holds the Rahmenfläche’s inset at the top', () => {
        // The header sits 26.95 px down; with its 20 px it holds 46.95 px on top.
        const frame = frameOf(CORNERS_96_0, { settings: { basePadding: 0 }, paddingPx: 0, footer: { shown: false } });

        expectSides(frame.content.inset, [0, 26.95, 26.95, 26.95]);
    });

    it('a painted Rahmenfläche around an invisible Inhaltsfläche: its inset beyond the padding', () => {
        // Padding 1 = 8 px lies between the two: 26.95 − 8 = 18.95 per side.
        const frame = frameOf(CORNERS_96_0, {
            content: { paint: INVISIBLE },
            header: { shown: false },
            footer: { shown: false },
        });

        expect(frame.content.square).toBe(true);
        expectSides(frame.content.inset, [18.95, 18.95, 18.95, 18.95]);
    });

    it('an own padding counts towards the inset: the larger, not the sum', () => {
        // Own padding 1 = 8 px (Slider): the contents sit 26.95 px in, not 34.95.
        const { content } = frameOf(CORNERS_96_0, { content: { paint: CARD, ownPaddingPx: 8 } });

        expectSides(content.inset, [26.95, 26.95, 26.95, 26.95]);
        expectSides(content.padding!, [26.95, 26.95, 26.95, 26.95]);
    });

    it('an own padding larger than the inset keeps the Inhaltsfläche’s own padding', () => {
        // Own padding 5 = 40 px > 26.95 px: nothing to add.
        const { content } = frameOf(CORNERS_96_0, { content: { paint: CARD, ownPaddingPx: 40 } });

        expectSides(content.inset, [26.95, 26.95, 26.95, 26.95]);
        expect(content.padding).toBeUndefined();
    });
});

describe('frameGeometry — square and invisible surfaces (ADR-0125 no. 7, 8)', () => {
    it('squaredCorner: both surfaces square, no inset, no line moves', () => {
        const frame = frameOf(CORNERS_96_0, { settings: { basePadding: 1, squaredCorner: true } });

        expect(frame.frame.square).toBe(true);
        expect(frame.content.square).toBe(true);
        expectSides(frame.content.inset, NONE);
        expect(frame.header).toBeUndefined();
        expect(frame.footer).toBeUndefined();
        expect(frame.iconInset).toBe(0);
    });

    it('surfaces that paint nothing are not rounded and do not inset', () => {
        const frame = frameOf(CORNERS_96_0, { frame: { size: { width: 600, height: 300 }, paint: INVISIBLE } });
        const invisible = frameOf(CORNERS_96_0, {
            frame: { size: { width: 600, height: 300 }, paint: INVISIBLE },
            content: { paint: INVISIBLE },
        });

        expect(frame.frame.square).toBe(true);
        expect(frame.header).toBeUndefined();
        expect(frame.footer).toBeUndefined();
        expect(invisible.content.square).toBe(true);
        expectSides(invisible.content.inset, NONE);
        expect(invisible.content.padding).toBeUndefined();
    });

    it('invisible surfaces under corners at the vis-2 radius keep their rounding, as without Theme-Ecken', () => {
        const frame = frameOf(on4(all(4)), {
            frame: { size: { width: 600, height: 300 }, paint: INVISIBLE },
            content: { paint: INVISIBLE },
        });

        expect(frame.frame.square).toBe(false);
        expect(frame.content.square).toBe(false);
    });

    it('an outline or a shadow paints', () => {
        const outlined = frameOf(CORNERS_96_0, {
            frame: { size: { width: 600, height: 300 }, paint: { ...INVISIBLE, outlined: true } },
        });
        const shadowed = frameOf(CORNERS_96_0, {
            frame: { size: { width: 600, height: 300 }, paint: { ...INVISIBLE, elevation: 2 } },
        });

        expect(outlined.frame.square).toBe(false);
        expect(shadowed.frame.square).toBe(false);
    });
});

/** 96/0 on the standard frame: the lines' Linienlage (see 'the Linienlage on flat surfaces'). */
const FLAT_HEADER_96_0: [number, number, number] = [8.96, 51.9, 0];
const FLAT_FOOTER_96_0: [number, number, number] = [8.96, 0, 51.9];

describe('frameGeometry — circle and ellipse keep their own round clip (ADR-0125 no. 9)', () => {
    it.each([['circle'], ['ellipse']])('%s: no inset on the Inhaltsfläche, the lines keep the Rahmenfläche’s', form => {
        const frame = frameOf(CORNERS_96_0, { settings: { basePadding: 1, [form]: true } });

        expectSides(frame.content.inset, NONE);
        expect(frame.content.padding).toBeUndefined();
        expectPlace(frame.header, FLAT_HEADER_96_0);
        expectPlace(frame.footer, FLAT_FOOTER_96_0);
    });

    it('a circle on an invisible Rahmenfläche: the icon stays at its corner', () => {
        const frame = frameOf(on4(all(96)), {
            frame: { size: { width: 600, height: 300 }, paint: INVISIBLE },
            settings: { basePadding: 1, circle: true },
        });

        expect(frame.iconInset).toBe(0);
    });
});

describe('frameGeometry — header and footer (ADR-0125 no. 5)', () => {
    it('96/0 on a square Rahmenfläche: each line keeps the inset of its round corner on both axes', () => {
        const frame = frameOf(CORNERS_96_0, {
            frame: { size: { width: 300, height: 300 }, paint: CARD },
            slot: { width: 284, height: 200 },
        });

        expectPlace(frame.header, [26.95, 26.95, 0]);
        expectPlace(frame.footer, [26.95, 0, 26.95]);
    });

    it('96/0 on the standard frame, twice as wide as high: each line rises, its round end keeps further in', () => {
        // The cost's slope 1/300 − reach'/600 vanishes where the arc's slope is 2: with the vis-2
        // radius's bound 0.2929 · 4 ≈ 1.17 px, (96 − d)/√(96² − (96 − d)²) = 2 → 96 − d = 96 · 2/√5 →
        // d ≈ 10.13, the line 10.13 − 1.17 ≈ 8.96 px from its edge; its end 96 − √(96² − 85.87²) −
        // 1.17 ≈ 51.90 px in.
        const frame = frameOf(CORNERS_96_0);

        expectPlace(frame.header, FLAT_HEADER_96_0);
        expectPlace(frame.footer, FLAT_FOOTER_96_0);
    });

    it('24: both lines move in on both axes, the half padding counted, not added', () => {
        const frame = frameOf(on4(all(24)));

        expectPlace(frame.header, [5.86, 5.86, 5.86]);
        expectPlace(frame.footer, [5.86, 5.86, 5.86]);
    });

    it('12: an inset within the half padding keeps the line’s distance from the edge', () => {
        expectPlace(frameOf(on4(all(12))).header, [4, 2.34, 2.34]);
    });

    it('a hidden or empty line moves nothing', () => {
        const frame = frameOf(CORNERS_96_0, { header: { shown: false, height: 20 }, footer: { shown: false } });

        expect(frame.header).toBeUndefined();
        expect(frame.footer).toBeUndefined();
    });

    it('400 × 100 at 96/0: each line stays at its half padding, out of every arc that reaches its height', () => {
        // Rahmenfläche 392 × 92: the browser draws its round corners at 92 px (f = 92 / 96). The flat
        // surface keeps the 20 px lines 4 px from their edge; their round end keeps out of the 92 px
        // arc with the vis-2 radius's bound 1.17 px: 92 − √(92² − (92 − 5.17)²) − 1.17 ≈ 60.42 px.
        // 68 px from the other edge the opposite arc reaches 92 − √(92² − 24²) ≈ 3.19 px in.
        const frame = frameOf(CORNERS_96_0, {
            frame: { size: { width: 392, height: 92 }, paint: CARD },
            slot: { width: 376, height: 36 },
        });

        expectPlace(frame.header, [4, 60.42, 3.19]);
        expectPlace(frame.footer, [4, 3.19, 60.42]);
    });

    it('the lines’ drop counts as spacing the contents hold: what lies between Rahmenfläche and slot', () => {
        // Square Rahmenfläche 300 × 300 at 96/0: padding 8 + line 20 + drop (26.95 − 4 = 22.95) =
        // 50.95 px on top and below, 8 px at the sides.
        const { held } = frameOf(CORNERS_96_0, {
            frame: { size: { width: 300, height: 300 }, paint: CARD },
            slot: { width: 284, height: 182 },
        });

        expectSides(held, [50.95, 8, 50.95, 8]);
    });

    it('without Theme-Ecken the slot lies the padding and the lines from the edge', () => {
        expectSides(frameOf(undefined).held, [28, 8, 28, 8]);
    });
});

describe('frameGeometry — the Linienlage on flat surfaces (ADR-0125 addendum "lines on flat surfaces")', () => {
    /** Theme-Ecken over modernDark's 10 px vis-2 radius, the spec's model. */
    const on10 = (corners: CornerGeometry['corners']): CornerGeometry => ({ corners, baseRadius: 10 });

    /** Widget 400 × 100 with header and footer: Rahmenfläche 392 × 92, the slot as wide as the padding leaves. */
    const flat = (corners: CornerGeometry['corners']): ReturnType<typeof frameGeometry> =>
        frameOf(on10(corners), {
            frame: { size: { width: 392, height: 92 }, paint: CARD },
            slot: { width: 376, height: 36 },
        });

    /** The Inhaltsfläche's height: what the spacing held on top and below leaves of the Rahmenfläche. */
    const contentHeight = ({ held }: ReturnType<typeof frameGeometry>, frameHeight: number): number =>
        Math.max(0, frameHeight - held.top - held.bottom);

    /** Theme-Ecken 96/0 over the 10 px vis-2 radius. */
    const C96_0 = { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 };

    it('400 × 100 with header and footer at 96/0: the Inhaltsfläche keeps its height', () => {
        // Without Theme-Ecken: 92 − 2 · (8 + 20) = 36 px. The lines stay at half the padding.
        expect(contentHeight(flat(C96_0), 92)).toBeCloseTo(36, 0);
    });

    it('400 × 100 with header and footer at 96: the Inhaltsfläche keeps its height too', () => {
        // The browser scales the corners to 46 px; the lines stay at half the padding (spec: about 35).
        expect(contentHeight(flat(all(96)), 92)).toBeCloseTo(36, 0);
    });

    // The spec's expectation table, Inhaltsfläche and header (distance / left end) after the fix.
    it.each([
        ['392 × 92, 96/0', 392, 92, C96_0, 36, [4, 54.04, 3.19]],
        ['392 × 92, 96', 392, 92, all(96), 36, [4, 18.79, 18.79]],
        ['152 × 92, 96/0', 152, 92, C96_0, 29.2, [7.4, 46.72, 4.18]],
        ['392 × 192, 96/0', 392, 192, C96_0, 130.29, [6.86, 50.84, 0]],
        ['292 × 292, 96', 292, 292, all(96), 193.62, [25.19, 25.19, 25.19]],
        ['292 × 292, 96/0', 292, 292, C96_0, 193.62, [25.19, 25.19, 0]],
        ['152 × 292, 96', 152, 292, all(96), 205.34, [19.33, 19.33, 19.33]],
        ['152 × 292, 96/0', 152, 292, C96_0, 193.62, [25.19, 25.19, 0]],
    ] as const)('%s: Inhaltsfläche %d px', (_, width, height, corners, content, header) => {
        const frame = frameOf(on10(corners), {
            frame: { size: { width, height }, paint: CARD },
            slot: { width: width - 16, height: content },
        });

        expect(contentHeight(frame, height)).toBeCloseTo(content, 1);
        expectPlace(frame.header, [...header]);
    });
});

describe('frameGeometry — the corner icon (ADR-0125 no. 5)', () => {
    it('keeps the inset of a round top-right corner', () => {
        expect(frameOf(on4({ topRight: 96 })).iconInset).toBeCloseTo(26.95, 2);
    });

    it('24: the inset of its 24 px corner', () => {
        expect(frameOf(on4(all(24))).iconInset).toBeCloseTo(5.86, 2);
    });

    it('96/0: the top-right corner is square, the icon stays at its corner', () => {
        expect(frameOf(CORNERS_96_0).iconInset).toBe(0);
    });

    it('on an invisible Rahmenfläche it keeps the inset of the painted Inhaltsfläche’s corner', () => {
        const frame = frameOf(on4({ topRight: 96 }), {
            frame: { size: { width: 600, height: 300 }, paint: INVISIBLE },
            content: { paint: { background: '#aa0000', elevation: 0, outlined: false } },
        });

        expect(frame.iconInset).toBeCloseTo(26.95, 2);
    });
});
