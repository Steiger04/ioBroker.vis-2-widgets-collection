/**
 * The Verlaufs-Lesung: one reading of a linear or radial gradient — its stops and what follows from
 * them. Expected values are literals: the stops as written, MUI's channels of each notation, the
 * midpoints the colour helpers have always reported and MUI's tint format.
 *
 * @module lib/helper/gradientReading.test
 */
import { describe, expect, it } from 'vitest';

import { readGradient, type GradientStop } from './gradientReading';

const RED = { r: 255, g: 0, b: 0, alpha: 1 };
const BLUE = { r: 0, g: 0, b: 255, alpha: 1 };
const BLACK = { r: 0, g: 0, b: 0, alpha: 1 };
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

describe('readGradient — the stops of every stop form', () => {
    it.each<[string, string, GradientStop[], string | undefined]>([
        [
            'hex',
            'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)',
            [
                { text: '#ff0000', position: 0, channels: RED },
                { text: '#0000ff', position: 100, channels: BLUE },
            ],
            'rgb(128, 0, 128)',
        ],
        [
            'rgb() and rgba()',
            'linear-gradient(90deg, rgb(255, 0, 0) 0%, rgba(0, 0, 255, 0.5) 100%)',
            [
                { text: 'rgb(255, 0, 0)', position: 0, channels: RED },
                { text: 'rgba(0, 0, 255, 0.5)', position: 100, channels: { ...BLUE, alpha: 0.5 } },
            ],
            'rgba(128, 0, 128, 0.75)',
        ],
        [
            'rgba() with an alpha written without its leading zero',
            'linear-gradient(90deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.1) 100%)',
            [
                { text: 'rgba(0,0,0,.1)', position: 0, channels: { ...BLACK, alpha: 0.1 } },
                { text: 'rgba(0,0,0,.1)', position: 100, channels: { ...BLACK, alpha: 0.1 } },
            ],
            'rgba(0, 0, 0, 0.1)',
        ],
        [
            'hsl()',
            'linear-gradient(90deg, hsl(0, 100%, 50%) 0%, hsl(240, 100%, 50%) 100%)',
            [
                { text: 'hsl(0, 100%, 50%)', position: 0, channels: RED },
                { text: 'hsl(240, 100%, 50%)', position: 100, channels: BLUE },
            ],
            'rgb(128, 0, 128)',
        ],
        [
            'color(srgb …)',
            'linear-gradient(90deg, color(srgb 1 0 0) 0%, #0000ff 100%)',
            [
                { text: 'color(srgb 1 0 0)', position: 0, channels: RED },
                { text: '#0000ff', position: 100, channels: BLUE },
            ],
            'rgb(128, 0, 128)',
        ],
        [
            'a fade to transparent (the colour it fades from, at alpha 0)',
            'linear-gradient(#ff0000 0%, TRANSPARENT 100%)',
            [
                { text: '#ff0000', position: 0, channels: RED },
                { text: 'transparent', position: 100 },
            ],
            'rgba(255, 0, 0, 0.5)',
        ],
        [
            'transparent stops only',
            'linear-gradient(transparent, transparent)',
            [
                { text: 'transparent', position: 0 },
                { text: 'transparent', position: 100 },
            ],
            undefined,
        ],
        [
            'a legacy direction word',
            'linear-gradient(left, #ff0000, #0000ff)',
            [
                { text: '#ff0000', position: 0, channels: RED },
                { text: '#0000ff', position: 100, channels: BLUE },
            ],
            'rgb(128, 0, 128)',
        ],
        [
            'a legacy radial position, shape and size',
            'radial-gradient(50% 50%, circle cover, #000000, #ffffff)',
            [
                { text: '#000000', position: 0, channels: BLACK },
                { text: '#ffffff', position: 100, channels: WHITE },
            ],
            'rgb(128, 128, 128)',
        ],
        [
            'stops without positions (spread evenly) and a colour hint (skipped)',
            'linear-gradient(to top left, #000000, 30%, #ffffff, #000000)',
            [
                { text: '#000000', position: 0, channels: BLACK },
                { text: '#ffffff', position: 50, channels: WHITE },
                { text: '#000000', position: 100, channels: BLACK },
            ],
            'rgb(255, 255, 255)',
        ],
        [
            'stops without positions between positioned neighbours (spread evenly between them)',
            'linear-gradient(90deg, #ff0000 20%, #00ff00, #00ffff, #0000ff 80%)',
            [
                { text: '#ff0000', position: 20, channels: RED },
                { text: '#00ff00', position: 40, channels: { r: 0, g: 255, b: 0, alpha: 1 } },
                { text: '#00ffff', position: 60, channels: { r: 0, g: 255, b: 255, alpha: 1 } },
                { text: '#0000ff', position: 80, channels: BLUE },
            ],
            'rgb(0, 255, 128)',
        ],
        [
            'a first stop without a position (at 0 %), the next ones up to their positioned neighbour',
            'linear-gradient(#ff0000, #00ff00, #0000ff 40%)',
            [
                { text: '#ff0000', position: 0, channels: RED },
                { text: '#00ff00', position: 20, channels: { r: 0, g: 255, b: 0, alpha: 1 } },
                { text: '#0000ff', position: 40, channels: BLUE },
            ],
            'rgb(0, 0, 255)',
        ],
        [
            'a last stop without a position (at 100 %), those before it from their positioned neighbour',
            'linear-gradient(#ff0000 60%, #00ff00, #0000ff)',
            [
                { text: '#ff0000', position: 60, channels: RED },
                { text: '#00ff00', position: 80, channels: { r: 0, g: 255, b: 0, alpha: 1 } },
                { text: '#0000ff', position: 100, channels: BLUE },
            ],
            'rgb(255, 0, 0)',
        ],
        [
            'a stop with two positions (its first counts)',
            'linear-gradient(-0.25turn, rgba(0, 0, 0, 0.5) 10% 20%, #ffffff)',
            [
                { text: 'rgba(0, 0, 0, 0.5)', position: 10, channels: { ...BLACK, alpha: 0.5 } },
                { text: '#ffffff', position: 100, channels: WHITE },
            ],
            // 50 % lies four ninths of the way from 10 % to 100 %: 255 × 4/9 ≈ 113, 0.5 + 0.5 × 4/9 ≈ 0.722.
            'rgba(113, 113, 113, 0.722)',
        ],
    ])('%s', (_label, value, stops, representative) => {
        const reading = readGradient(value);
        expect(reading?.stops).toEqual(stops);
        expect(reading?.representative).toBe(representative);
    });

    it.each([
        ['a colour name among the stops', 'linear-gradient(red, #000000, #ffffff)'],
        ['a CSS variable among the stops', 'radial-gradient(circle, var(--x, #ff0000), #000000, #ffffff)'],
        ['a stop outside sRGB', 'linear-gradient(color(display-p3 1 0 0), #000000)'],
        ['a single stop', 'linear-gradient(90deg, #000000)'],
        ['a conic gradient', 'conic-gradient(#000000, #ffffff)'],
        ['a repeating gradient', 'repeating-linear-gradient(90deg, #000000 0 10px, #ffffff 10px 20px)'],
        ['a solid colour', '#ff0000'],
        ['no text', null],
    ])('reads nothing from %s', (_label, value) => {
        expect(readGradient(value)).toBeUndefined();
    });

    it('tells a linear from a radial gradient, in any letter case', () => {
        expect(readGradient('LINEAR-GRADIENT(#000000, #ffffff)')?.kind).toBe('linear');
        expect(readGradient('Radial-Gradient(circle, #000000, #ffffff)')?.kind).toBe('radial');
    });
});

describe('readGradient — the tint at an opacity', () => {
    it('tints every stop, keeping geometry, positions and spacing as written', () => {
        expect(readGradient('linear-gradient(90deg, #ff0000 0%,#0000ff   100%)')?.tint(0.5)).toBe(
            'linear-gradient(90deg, rgba(255, 0, 0, 0.5) 0%,rgba(0, 0, 255, 0.5)   100%)',
        );
    });

    it('multiplies a stop of its own alpha and tints hsl() and color(srgb …) stops as MUI writes them', () => {
        expect(
            readGradient('radial-gradient(circle, rgba(0, 0, 0, 0.5), hsl(0, 100%, 50%), color(srgb 1 0 0))')?.tint(
                0.5,
            ),
        ).toBe('radial-gradient(circle, rgba(0, 0, 0, 0.25), hsla(0, 100%, 50%, 0.5), color(srgb 1 0 0 /0.5))');
    });

    it('leaves a transparent stop as it is', () => {
        expect(readGradient('linear-gradient(#ff0000, transparent)')?.tint(0.5)).toBe(
            'linear-gradient(rgba(255, 0, 0, 0.5), transparent)',
        );
    });

    it('has none for transparent stops only', () => {
        expect(readGradient('linear-gradient(transparent, transparent)')?.tint(0.5)).toBeUndefined();
    });
});

describe('readGradient — the measurable points', () => {
    it('are the opaque stops, in order (Perlmutt as approved)', () => {
        expect(readGradient('linear-gradient(135deg, #fdf1f7 0%, #f1f0fe 55%, #ecf4fe 100%)')?.points).toEqual([
            { r: 253, g: 241, b: 247, alpha: 1 },
            { r: 241, g: 240, b: 254, alpha: 1 },
            { r: 236, g: 244, b: 254, alpha: 1 },
        ]);
    });

    it.each([
        ['a translucent stop', 'linear-gradient(90deg, #ffffff, rgba(0, 0, 0, 0.5))'],
        ['a transparent stop', 'linear-gradient(90deg, #ffffff, transparent)'],
    ])('are none with %s — what lies beneath is unknown', (_label, value) => {
        expect(readGradient(value)?.points).toBeUndefined();
    });
});

describe('readGradient — the ECharts stops', () => {
    it('draw a linear gradient along its direction, a fade in the colour it fades', () => {
        expect(readGradient('linear-gradient(90deg, #ff0000 0%, transparent 50%, #0000ff 100%)')?.echarts).toEqual({
            type: 'linear',
            x: 0,
            y: 0.5,
            x2: 1,
            y2: 0.5,
            colorStops: [
                { offset: 0, color: '#ff0000' },
                { offset: 0.5, color: 'rgba(255, 0, 0, 0)' },
                { offset: 0.5, color: 'rgba(0, 0, 255, 0)' },
                { offset: 1, color: '#0000ff' },
            ],
        });
    });

    it.each([
        ['a radial gradient', 'radial-gradient(#aaaaaa, #bbbbbb)'],
        ['an unclosed gradient', 'linear-gradient(#aaaaaa, #bbbbbb'],
        ['transparent stops only', 'linear-gradient(transparent, transparent)'],
    ])('are none for %s', (_label, value) => {
        expect(readGradient(value)?.echarts).toBeUndefined();
    });
});
