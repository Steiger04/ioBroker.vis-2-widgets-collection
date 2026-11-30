/**
 * Unit tests for the gradient-stop extractor (visualMap colour scale → echarts colour array).
 *
 * @module lib/helper/extractColorFromValue.test
 */
import { describe, expect, it } from 'vitest';

import { extractColorFromValue, extractGradientColors, toEchartsLinearGradient } from './extractColorFromValue';

describe('extractGradientColors', () => {
    it('extracts stops from a linear-gradient with explicit positions, in order', () => {
        expect(extractGradientColors('linear-gradient(90deg, #1976d2 0%, #4caf50 100%)')).toEqual([
            '#1976d2',
            '#4caf50',
        ]);
    });

    it('extracts more than two stops in gradient order', () => {
        expect(extractGradientColors('linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)')).toEqual([
            '#ff0000',
            '#00ff00',
            '#0000ff',
        ]);
    });

    it('handles rgba stops', () => {
        expect(extractGradientColors('linear-gradient(90deg, rgba(255,0,0,0.5) 0%, rgba(0,0,255,1) 100%)')).toEqual([
            'rgba(255,0,0,0.5)',
            'rgba(0,0,255,1)',
        ]);
    });

    it('returns null for a solid colour (not a gradient)', () => {
        expect(extractGradientColors('#ff0000')).toBeNull();
        expect(extractGradientColors('rgba(1,2,3,0.5)')).toBeNull();
    });

    it('returns null for null / undefined / empty', () => {
        expect(extractGradientColors(null)).toBeNull();
        expect(extractGradientColors(undefined)).toBeNull();
        expect(extractGradientColors('')).toBeNull();
    });

    it.each([
        ['a colour name', 'linear-gradient(90deg, #000000, red, #ffffff)'],
        ['a CSS variable with a hex fallback', 'radial-gradient(circle, var(--x, #ff0000), #000000, #ffffff)'],
    ])('returns null when one stop is %s — a stop no colour calculation reads is never skipped', (_label, value) => {
        expect(extractGradientColors(value)).toBeNull();
    });

    it('reads hsl() stops in both syntaxes, as the colour calculation reads a solid hsl()', () => {
        expect(
            extractGradientColors('linear-gradient(to right, hsl(0, 100%, 50%), #000000, hsl(0 0% 100% / 50%))'),
        ).toEqual(['hsl(0, 100%, 50%)', '#000000', 'hsl(0 0% 100% / 50%)']);
    });

    it('keeps a transparent stop in its place — what no colour calculation measures stays visible to the caller', () => {
        expect(extractGradientColors('linear-gradient(#000000 0%, transparent 50%, #ffffff 100%)')).toEqual([
            '#000000',
            'transparent',
            '#ffffff',
        ]);
    });

    it.each([
        ['linear-gradient(top, #000000, #ffffff)'],
        ['linear-gradient(left top, #000000, #ffffff)'],
        ['radial-gradient(center, #000000, #ffffff)'],
        ['radial-gradient(50% 50%, circle cover, #000000, #ffffff)'],
        ['radial-gradient(center, ellipse farthest-corner, #000000, #ffffff)'],
    ])('ignores the legacy direction and shape words of %s', value => {
        expect(extractGradientColors(value)).toEqual(['#000000', '#ffffff']);
    });

    it('reads every stop behind a direction, a radial shape or an interpolation space, and skips colour hints', () => {
        expect(extractGradientColors('linear-gradient(to top left, #000000, 30%, #ffffff)')).toEqual([
            '#000000',
            '#ffffff',
        ]);
        expect(extractGradientColors('radial-gradient(ellipse at 30% 40%, #000000, #ffffff)')).toEqual([
            '#000000',
            '#ffffff',
        ]);
        expect(extractGradientColors('radial-gradient(40px, #000000, #ffffff)')).toEqual(['#000000', '#ffffff']);
        expect(extractGradientColors('linear-gradient(in oklch, #000000, #ffffff)')).toEqual(['#000000', '#ffffff']);
        expect(extractGradientColors('linear-gradient(-0.25turn, rgba(0, 0, 0, 0.5) 10% 20%, #ffffff)')).toEqual([
            'rgba(0, 0, 0, 0.5)',
            '#ffffff',
        ]);
    });
});

describe('extractColorFromValue — a solid colour (frozen reading, ADR-0004)', () => {
    it.each([
        '#ff0000',
        '#f00',
        '#ff000080',
        'rgb(255, 0, 0)',
        'rgba(255, 0, 0, 0.5)',
        'RGBA(255,0,0,0.5)',
        ' #ff0000 ',
    ])('passes %s on as it stands (trimmed)', value => {
        expect(extractColorFromValue(value)).toBe(value.trim());
    });

    it.each([
        ['hsl()', 'hsl(0, 100%, 50%)'],
        ['a #rgba', '#f00f'],
        ['rgb() in space syntax', 'rgb(51 153 204)'],
        ['an alpha without its leading zero (read digit by digit as 5)', 'rgba(0, 0, 0, .5)'],
        ['a channel beyond 255', 'rgb(300, 0, 0)'],
        ['color()', 'color(srgb 1 0 0)'],
        ['a colour name', 'red'],
        ['transparent', 'transparent'],
    ])('has none for %s', (_label, value) => {
        expect(extractColorFromValue(value)).toBeNull();
    });
});

describe('extractColorFromValue — the midpoint of a gradient', () => {
    it('has none when a stop no colour calculation reads stands in the gradient (instead of a midpoint between the others)', () => {
        // CSS puts #000000 at 50 % — skipping 'red' would move it to 0 % and report grey.
        expect(extractColorFromValue('linear-gradient(red, #000000, #ffffff)')).toBeNull();
    });

    it('reads the midpoint between hsl() stops', () => {
        expect(extractColorFromValue('linear-gradient(90deg, hsl(0, 100%, 50%) 0%, hsl(240, 100%, 50%) 100%)')).toBe(
            'rgb(128, 0, 128)',
        );
    });

    it('reads the midpoint behind a legacy direction word', () => {
        expect(extractColorFromValue('linear-gradient(left, #ff0000, #0000ff)')).toBe('rgb(128, 0, 128)');
    });

    it('keeps the colour of a fade to transparent, as CSS draws it (premultiplied): only its alpha falls', () => {
        expect(extractColorFromValue('linear-gradient(#ff0000 0%, transparent 100%)')).toBe('rgba(255, 0, 0, 0.5)');
        expect(extractColorFromValue('linear-gradient(transparent 0%, #0000ff 100%)')).toBe('rgba(0, 0, 255, 0.5)');
        // 50 % lies a sixth of the way from the red stop at 40 % to the transparent end.
        expect(extractColorFromValue('linear-gradient(#ff0000, #ff0000 40%, transparent)')).toBe(
            'rgba(255, 0, 0, 0.833)',
        );
    });

    it('keeps the alpha of a stop written without its leading zero, as CSS reads it', () => {
        expect(extractColorFromValue('linear-gradient(90deg, rgba(0,0,0,.1) 0%, rgba(0,0,0,.1) 100%)')).toBe(
            'rgba(0, 0, 0, 0.1)',
        );
    });

    it('has none for a gradient of transparent stops only', () => {
        expect(extractColorFromValue('linear-gradient(transparent, transparent)')).toBeNull();
    });
});

describe('toEchartsLinearGradient', () => {
    it('parses stops + a 180deg angle into a vertical top→bottom gradient', () => {
        const g = toEchartsLinearGradient('linear-gradient(180deg, #8ec6ad 0%, #ffe 100%)');
        expect(g).toEqual({
            type: 'linear',
            x: 0.5,
            y: 0,
            x2: 0.5,
            y2: 1,
            colorStops: [
                { offset: 0, color: '#8ec6ad' },
                { offset: 1, color: '#ffe' },
            ],
        });
    });

    it('parses a 90deg angle into a horizontal left→right gradient', () => {
        const g = toEchartsLinearGradient('linear-gradient(90deg, #aaa 0%, #bbb 100%)');
        expect(g).toMatchObject({ x: 0, y: 0.5, x2: 1, y2: 0.5 });
        expect(g!.colorStops.map(s => s.color)).toEqual(['#aaa', '#bbb']);
    });

    it('maps the "to top" keyword (0deg) to a bottom→top gradient', () => {
        const g = toEchartsLinearGradient('linear-gradient(to top, #aaa 0%, #bbb 100%)');
        expect(g).toMatchObject({ x: 0.5, y: 1, x2: 0.5, y2: 0 });
    });

    it('maps the "to right" keyword to a left→right gradient', () => {
        const g = toEchartsLinearGradient('linear-gradient(to right, #aaa 0%, #bbb 100%)');
        expect(g).toMatchObject({ x: 0, y: 0.5, x2: 1, y2: 0.5 });
    });

    it('defaults to top→bottom when no direction is given', () => {
        const g = toEchartsLinearGradient('linear-gradient(#aaa, #bbb)');
        expect(g).toMatchObject({ x: 0.5, y: 0, x2: 0.5, y2: 1 });
    });

    it('distributes stops evenly when positions are missing', () => {
        const g = toEchartsLinearGradient('linear-gradient(180deg, #aaa, #bbb, #ccc)');
        expect(g!.colorStops.map(s => s.offset)).toEqual([0, 0.5, 1]);
    });

    it('reads the gradient function, its direction and its stops in any letter case, as CSS does', () => {
        const g = toEchartsLinearGradient('LINEAR-GRADIENT(90DEG, #AAA 0%, RGB(0, 0, 255) 100%)');

        expect(g).toMatchObject({ x: 0, y: 0.5, x2: 1, y2: 0.5 });
        expect(g!.colorStops).toEqual([
            { offset: 0, color: '#AAA' },
            { offset: 1, color: 'RGB(0, 0, 255)' },
        ]);
        expect(toEchartsLinearGradient('Linear-Gradient(TO TOP, #aaa, #bbb)')).toMatchObject({ y: 1, y2: 0 });
    });

    it('reads the direction in front of an hsl() or a transparent first stop', () => {
        expect(toEchartsLinearGradient('linear-gradient(90deg, hsl(0, 100%, 50%) 0%, #0000ff 100%)')).toEqual({
            type: 'linear',
            x: 0,
            y: 0.5,
            x2: 1,
            y2: 0.5,
            colorStops: [
                { offset: 0, color: 'hsl(0, 100%, 50%)' },
                { offset: 1, color: '#0000ff' },
            ],
        });
        expect(toEchartsLinearGradient('linear-gradient(to right, transparent 0%, #0000ff 100%)')).toMatchObject({
            x: 0,
            y: 0.5,
            x2: 1,
            y2: 0.5,
        });
    });

    it('draws a fade to transparent in the colour it fades, on either side of a transparent stop', () => {
        expect(
            toEchartsLinearGradient('linear-gradient(180deg, rgba(84, 112, 198, 0.6) 0%, transparent 100%)')!
                .colorStops,
        ).toEqual([
            { offset: 0, color: 'rgba(84, 112, 198, 0.6)' },
            { offset: 1, color: 'rgba(84, 112, 198, 0)' },
        ]);
        expect(
            toEchartsLinearGradient('linear-gradient(90deg, #ff0000 0%, transparent 50%, #0000ff 100%)')!.colorStops,
        ).toEqual([
            { offset: 0, color: '#ff0000' },
            { offset: 0.5, color: 'rgba(255, 0, 0, 0)' },
            { offset: 0.5, color: 'rgba(0, 0, 255, 0)' },
            { offset: 1, color: '#0000ff' },
        ]);
    });

    it('returns null for a solid colour or radial-gradient', () => {
        expect(toEchartsLinearGradient('#ff0000')).toBeNull();
        expect(toEchartsLinearGradient('radial-gradient(#aaa, #bbb)')).toBeNull();
    });

    it('returns null for null / undefined / empty', () => {
        expect(toEchartsLinearGradient(null)).toBeNull();
        expect(toEchartsLinearGradient(undefined)).toBeNull();
        expect(toEchartsLinearGradient('')).toBeNull();
    });
});
