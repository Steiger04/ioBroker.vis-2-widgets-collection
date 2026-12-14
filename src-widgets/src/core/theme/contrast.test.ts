/**
 * The Kontrastprüfung (ADR-0126): the one contrast rule the AA gate, the studio hints and the
 * opacity slider's mark measure with. Expected values are the approved Vorlagen
 * values (ADR-0126), the spec's measured ones and well-known WCAG reference pairs.
 *
 * @module core/theme/contrast.test
 */
import { describe, expect, it } from 'vitest';

import {
    contrastRatio,
    glassContrast,
    glassMix,
    glassMixes,
    isMeasurable,
    minGlassOpacity,
    solidLuminance,
    solidMix,
    solidRatio,
    TEXT_ON_GLASS,
    translucentMix,
} from './contrast';

/** The ratio of a measurable result, failing the test for an unreadable one. */
const ratioOf = (result: ReturnType<typeof contrastRatio>): number => {
    if (result.kind !== 'ratio') {
        throw new Error(`no ratio: ${JSON.stringify(result)}`);
    }
    return result.ratio;
};

describe('contrastRatio — WCAG 2.2 contrast of a text colour on a surface', () => {
    it('measures white on black as 21:1, in either order', () => {
        expect(ratioOf(contrastRatio('#ffffff', '#000000'))).toBe(21);
        expect(ratioOf(contrastRatio('#000000', '#ffffff'))).toBe(21);
    });

    it('measures a colour on itself as 1:1', () => {
        expect(ratioOf(contrastRatio('#47785a', '#47785a'))).toBe(1);
    });

    it('measures the pairs the spec found below AA in the former Vorlagen', () => {
        // Salbei: the text followed the primary #5b8c6a on white.
        expect(ratioOf(contrastRatio('#5b8c6a', '#ffffff'))).toBeCloseTo(3.89, 2);
        // Tageslicht: the secondary #0ea5e9 on its white Widget-Fläche.
        expect(ratioOf(contrastRatio('#0ea5e9', '#ffffff'))).toBeCloseTo(2.77, 2);
    });

    it('reads every notation a colour calculation reads', () => {
        expect(ratioOf(contrastRatio('rgb(255, 255, 255)', '#000'))).toBe(21);
        expect(ratioOf(contrastRatio('RGB(255 255 255)', 'hsl(0, 0%, 0%)'))).toBe(21);
        expect(ratioOf(contrastRatio('#FFFF', '#000000FF'))).toBe(21);
    });

    it('draws a translucent text colour over the surface first', () => {
        // MUI's light secondary text, rgba(0, 0, 0, 0.6), paints #666666 on white: 5.74:1.
        expect(ratioOf(contrastRatio('rgba(0, 0, 0, 0.6)', '#ffffff'))).toBeCloseTo(5.74, 2);
    });
});

describe('contrastRatio on a Theme-Verlauf — the weakest stop decides', () => {
    it('measures the Sekundärtext of Perlmutt at its weakest stop (#f1f0fe, approved: 6.91:1)', () => {
        const perlmutt = 'linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)';
        expect(ratioOf(contrastRatio('#544f68', perlmutt))).toBeCloseTo(6.91, 2);
    });

    it('measures the Sekundärtext of Aurora at its weakest stop (#0e2a29, approved: 6.93:1), linear or radial', () => {
        expect(
            ratioOf(contrastRatio('#a0b1c4', 'linear-gradient(145deg, #0e2a29 0%, #13203a 55%, #1d1637 100%)')),
        ).toBeCloseTo(6.93, 2);
        expect(
            ratioOf(contrastRatio('#a0b1c4', 'radial-gradient(circle at 30% 40%, #0e2a29, #13203a 55%, #1d1637)')),
        ).toBeCloseTo(6.93, 2);
    });

    it('fails a text that is unreadable at one end of the gradient only', () => {
        expect(ratioOf(contrastRatio('#000000', 'linear-gradient(90deg, #ffffff 0%, #000000 100%)'))).toBe(1);
    });
});

/** Klarglas and Rauchglas as approved (ADR-0126). */
const KLARGLAS = { paper: '#ffffff', text: '#1d1d1f', text2: '#3d3d41' };
const RAUCHGLAS = { paper: '#2c2c2e', text: '#f5f5f7', text2: '#d1d1d6' };

describe('glassMix — the glass tint at an opacity over pure black and pure white', () => {
    it('mixes Rauchglas at 78 % as approved', () => {
        expect(glassMix(RAUCHGLAS.paper, 0.78, '#000000')).toBe('#222224');
        expect(glassMix(RAUCHGLAS.paper, 0.78, '#ffffff')).toBe('#5a5a5c');
    });

    it('is the tint itself when opaque and the backdrop when fully clear', () => {
        expect(glassMix(RAUCHGLAS.paper, 1, '#ffffff')).toBe('#2c2c2e');
        expect(glassMix(RAUCHGLAS.paper, 0, '#ffffff')).toBe('#ffffff');
    });

    it('has no mix for a tint no colour calculation reads, nor for a gradient', () => {
        expect(glassMix('var(--x)', 0.5, '#000000')).toBeUndefined();
        expect(glassMix('linear-gradient(90deg, #ffffff, #000000)', 0.5, '#000000')).toBeUndefined();
    });
});

describe('glassContrast — the weakest contrast over the tint on black and on white', () => {
    it('measures the Sekundärtext of Klarglas at 66 % over black, its weaker backdrop (approved: 4.55:1)', () => {
        expect(ratioOf(glassContrast(KLARGLAS.text2, KLARGLAS.paper, 0.66))).toBeCloseTo(4.55, 2);
    });

    it('equals the contrast on the tint when the glass is opaque', () => {
        expect(ratioOf(glassContrast('#5b8c6a', '#ffffff', 1))).toBeCloseTo(3.89, 2);
    });

    it('takes every stop of a tinting Theme-Verlauf', () => {
        expect(ratioOf(glassContrast('#000000', 'linear-gradient(90deg, #ffffff 0%, #000000 100%)', 1))).toBe(1);
    });

    it('reports a tint or a text no colour calculation reads', () => {
        expect(glassContrast('#000000', 'var(--x)', 0.7)).toEqual({ kind: 'unreadable', value: 'var(--x)' });
        expect(glassContrast('red', '#ffffff', 0.7)).toEqual({ kind: 'unreadable', value: 'red' });
    });
});

describe('glass that darkens what lies behind (ADR-0126 addendum 2026-12-01 "glass look")', () => {
    it('text on glass holds 3:1, the threshold for large text', () => {
        expect(TEXT_ON_GLASS).toBe(3);
    });

    it('mixes the tint over black and over white darkened to 60 % (white × 0.6 = 153, as the browser filters)', () => {
        expect(glassMixes(RAUCHGLAS.paper, 0.33, 0.6)).toEqual(['rgb(15, 15, 15)', 'rgb(117, 117, 118)']);
    });

    it('measures the weakest contrast over the darkened backdrops', () => {
        // White text on #2c2c2e at 33 % over white × 0.6 = rgb(117, 117, 118): 4.60:1 — over plain white 1.96:1.
        expect(ratioOf(glassContrast('#ffffff', RAUCHGLAS.paper, 0.33, 0.6))).toBeCloseTo(4.6, 2);
        expect(ratioOf(glassContrast('#ffffff', RAUCHGLAS.paper, 0.33))).toBeLessThan(3);
    });

    it('needs 33 % Rauchglas (darkened) and 53 % Klarglas for 3:1 — the Vorlagen values', () => {
        expect(minGlassOpacity(RAUCHGLAS.paper, [RAUCHGLAS.text, RAUCHGLAS.text2], TEXT_ON_GLASS, 0.6)).toEqual({
            kind: 'opacity',
            opacity: 0.33,
        });
        expect(minGlassOpacity(KLARGLAS.paper, [KLARGLAS.text, KLARGLAS.text2], TEXT_ON_GLASS)).toEqual({
            kind: 'opacity',
            opacity: 0.53,
        });
    });
});

describe('minGlassOpacity — the lowest opacity at which every text holds over black and white', () => {
    it('is 66 % for Klarglas and 78 % for Rauchglas (approved values)', () => {
        expect(minGlassOpacity(KLARGLAS.paper, [KLARGLAS.text, KLARGLAS.text2])).toEqual({
            kind: 'opacity',
            opacity: 0.66,
        });
        expect(minGlassOpacity(RAUCHGLAS.paper, [RAUCHGLAS.text, RAUCHGLAS.text2])).toEqual({
            kind: 'opacity',
            opacity: 0.78,
        });
    });

    it('holds the given threshold — 3:1 for accents asks for less opacity than text', () => {
        const forAccent = minGlassOpacity(KLARGLAS.paper, [KLARGLAS.text2], 3);
        expect(forAccent.kind).toBe('opacity');
        expect(forAccent.kind === 'opacity' && forAccent.opacity).toBeLessThan(0.66);
    });

    it('is unreachable when even the opaque tint misses the threshold', () => {
        // White on #808080 reaches 3.95:1 at most.
        expect(minGlassOpacity('#808080', ['#ffffff'])).toEqual({ kind: 'unreachable' });
    });

    it('reports a tint or a text no colour calculation reads', () => {
        expect(minGlassOpacity('transparent', ['#000000'])).toEqual({ kind: 'unreadable', value: 'transparent' });
        expect(minGlassOpacity('#ffffff', ['#000000', 'var(--text)'])).toEqual({
            kind: 'unreadable',
            value: 'var(--text)',
        });
    });
});

describe('contrastRatio — values no colour calculation reads are reported, not measured', () => {
    it.each(['red', 'var(--text)', 'transparent', 'currentColor'])('a text colour %s', value => {
        expect(contrastRatio(value, '#ffffff')).toEqual({ kind: 'unreadable', value });
    });

    it.each([
        ['a colour name', 'white'],
        ['a CSS variable', 'var(--vis2-bg-color)'],
        ['transparent', 'transparent'],
        ['a translucent surface (what lies beneath is unknown)', 'rgba(255, 255, 255, 0.5)'],
        ['a conic gradient', 'conic-gradient(#000000, #ffffff)'],
        ['a repeating gradient', 'repeating-linear-gradient(90deg, #000000 0 10px, #ffffff 10px 20px)'],
        ['a gradient with a named stop', 'linear-gradient(90deg, #ffffff, black, #ffffff)'],
        ['a gradient with a translucent stop', 'linear-gradient(90deg, #ffffff, rgba(0, 0, 0, 0.5))'],
        ['an unclosed gradient', 'linear-gradient(90deg, #ffffff, #000000'],
    ])('a surface with %s', (_label, value) => {
        expect(contrastRatio('#000000', value)).toEqual({ kind: 'unreadable', value });
    });
});

describe('isMeasurable — whether the Kontrastprüfung measures a colour at all', () => {
    it.each([
        ['an opaque hex', '#3d3d41', true],
        ['rgb()', 'rgb(255, 255, 255)', true],
        ['hsl()', 'hsl(0, 0%, 0%)', true],
        ['a translucent colour (drawn over the surface first)', 'rgba(0, 0, 0, 0.6)', true],
        ['a colour name', 'gray', false],
        ['a CSS variable', 'var(--my-text)', false],
        ['transparent', 'transparent', false],
        ['currentColor', 'currentColor', false],
    ])('as a text or accent colour: %s → %s', (_label, value, expected) => {
        expect(isMeasurable(value, 'foreground')).toBe(expected);
    });

    it.each([
        ['an opaque hex', '#ffffff', true],
        ['hsl()', 'hsl(0, 0%, 0%)', true],
        ['a Theme-Verlauf of opaque stops', 'linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)', true],
        ['a radial Theme-Verlauf', 'radial-gradient(circle at 30% 40%, #0e2a29, #13203a 55%, #1d1637)', true],
        ['a colour name', 'white', false],
        ['a CSS variable', 'var(--vis2-bg-color)', false],
        ['transparent', 'transparent', false],
        ['a translucent surface (what lies beneath is unknown)', 'rgba(255, 255, 255, 0.5)', false],
        ['a gradient with a translucent stop', 'linear-gradient(90deg, #ffffff, rgba(0, 0, 0, 0.5))', false],
        ['a gradient with a named stop', 'linear-gradient(90deg, #ffffff, black, #ffffff)', false],
        ['a conic gradient', 'conic-gradient(#000000, #ffffff)', false],
    ])('as a surface: %s → %s', (_label, value, expected) => {
        expect(isMeasurable(value, 'surface')).toBe(expected);
    });
});

describe('solidRatio — the WCAG 2.2 ratio of two opaque solid colours', () => {
    it('measures the WCAG reference pairs, in either order', () => {
        expect(solidRatio('#000000', '#ffffff')).toBe(21);
        expect(solidRatio('#ffffff', '#000000')).toBe(21);
        // The WCAG reference grey on white: 4.54:1.
        expect(solidRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
        // White on the vis-2 modern dark error #E5534B: 3.7:1 (below AA).
        expect(solidRatio('#ffffff', '#E5534B')).toBeCloseTo(3.7, 1);
    });

    it('reads every notation a colour calculation reads', () => {
        expect(solidRatio('rgb(255, 255, 255)', 'hsl(0, 0%, 0%)')).toBe(21);
        expect(solidRatio('#FFF', 'rgba(0, 0, 0, 1)')).toBe(21);
    });

    it.each([
        ['a translucent colour', 'rgba(0, 0, 0, 0.6)'],
        ['a gradient', 'linear-gradient(90deg, #000000, #000000)'],
        ['a colour name', 'black'],
        ['a CSS variable', 'var(--my-text)'],
    ])('measures no %s', (_label, value) => {
        expect(solidRatio(value, '#ffffff')).toBeUndefined();
        expect(solidRatio('#ffffff', value)).toBeUndefined();
    });
});

describe('solidLuminance — the WCAG 2.2 relative luminance of an opaque solid colour', () => {
    it('reads black as 0, white as 1 and the WCAG reference grey #767676 as 0.181', () => {
        expect(solidLuminance('#000000')).toBe(0);
        expect(solidLuminance('#ffffff')).toBe(1);
        expect(solidLuminance('#767676')).toBeCloseTo(0.181, 3);
    });

    it('reads no translucent colour, gradient or colour name', () => {
        expect(solidLuminance('rgba(255, 255, 255, 0.5)')).toBeUndefined();
        expect(solidLuminance('linear-gradient(90deg, #ffffff, #ffffff)')).toBeUndefined();
        expect(solidLuminance('white')).toBeUndefined();
    });
});

describe('solidMix — a colour at an opacity over an opaque solid, as painted', () => {
    it('mixes the vis-2 modern dark error at 0.16 over its paper #121A26 to rgb(52, 35, 44)', () => {
        expect(solidMix('#E5534B', '#121A26', 0.16)).toBe('rgb(52, 35, 44)');
    });

    it("draws a translucent colour with its own alpha: MUI's light secondary text paints #666666 on white", () => {
        expect(solidMix('rgba(0, 0, 0, 0.6)', '#ffffff')).toBe('rgb(102, 102, 102)');
    });

    it('multiplies its own alpha by the opacity and rounds to the 8-bit channels the browser paints', () => {
        expect(solidMix('rgba(255, 255, 255, 0.5)', '#000000', 0.5)).toBe('rgb(64, 64, 64)');
        expect(solidMix('#ffffff', '#000000', 0.5)).toBe('rgb(128, 128, 128)');
        expect(solidMix('#ffffff', '#000000')).toBe('rgb(255, 255, 255)');
    });

    it('clamps an alpha past 1 to opaque, as CSS paints it', () => {
        expect(solidMix('rgba(255, 0, 0, 1.5)', '#000000')).toBe('rgb(255, 0, 0)');
    });

    it('mixes nothing over a translucent ground, and no gradient or colour name', () => {
        expect(solidMix('#ffffff', 'rgba(0, 0, 0, 0.5)')).toBeUndefined();
        expect(solidMix('linear-gradient(90deg, #ffffff, #ffffff)', '#000000')).toBeUndefined();
        expect(solidMix('#ffffff', 'black')).toBeUndefined();
    });
});

describe('translucentMix — two translucent tints laid one over the other, as one', () => {
    it('lays white at 0.5 over black at 0.5: alpha 0.5 + 0.5 × 0.5 = 0.75, channels 127.5 / 0.75 = 170', () => {
        expect(translucentMix('rgba(255, 255, 255, 0.5)', 'rgba(0, 0, 0, 0.5)')).toBe('rgba(170, 170, 170, 0.75)');
    });

    it('gives an opaque top as it is, and a fully transparent top the colour beneath', () => {
        expect(translucentMix('#ff0000', 'rgba(0, 0, 255, 0.3)')).toBe('rgba(255, 0, 0, 1)');
        expect(translucentMix('rgba(255, 255, 255, 0)', 'rgba(0, 0, 255, 0.4)')).toBe('rgba(0, 0, 255, 0.4)');
    });

    it('gives transparent where both are fully transparent', () => {
        expect(translucentMix('rgba(255, 255, 255, 0)', 'rgba(0, 0, 0, 0)')).toBe('rgba(0, 0, 0, 0)');
    });

    it('mixes no gradient and no colour name', () => {
        expect(translucentMix('linear-gradient(90deg, #ffffff, #ffffff)', 'rgba(0, 0, 0, 0.5)')).toBeUndefined();
        expect(translucentMix('rgba(255, 255, 255, 0.5)', 'black')).toBeUndefined();
    });
});

describe('glassMixes — every opaque colour a glass tint shows over pure black and pure white', () => {
    it('mixes Rauchglas at 0.78 over black and over white', () => {
        expect(glassMixes('#2c2c2e', 0.78)).toEqual(['rgb(34, 34, 36)', 'rgb(90, 90, 92)']);
    });

    it('mixes Klarglas at 0.66 over black and over white', () => {
        expect(glassMixes('#ffffff', 0.66)).toEqual(['rgb(168, 168, 168)', 'rgb(255, 255, 255)']);
    });

    it('mixes a Theme-Verlauf stop by stop', () => {
        expect(glassMixes('linear-gradient(90deg, #ffffff 0%, #000000 100%)', 0.5)).toEqual([
            'rgb(128, 128, 128)',
            'rgb(255, 255, 255)',
            'rgb(0, 0, 0)',
            'rgb(128, 128, 128)',
        ]);
    });

    it('mixes no tint no colour calculation reads or that is translucent', () => {
        expect(glassMixes('white', 0.5)).toBeUndefined();
        expect(glassMixes('rgba(255, 255, 255, 0.5)', 0.5)).toBeUndefined();
    });
});
