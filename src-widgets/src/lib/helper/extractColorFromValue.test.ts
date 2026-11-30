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
        ['transparent', 'linear-gradient(#000000 0%, transparent 50%, #ffffff 100%)'],
        ['a CSS variable with a hex fallback', 'radial-gradient(circle, var(--x, #ff0000), #000000, #ffffff)'],
        ['hsl()', 'linear-gradient(to right, hsl(0, 100%, 50%), #000000, #ffffff)'],
    ])('returns null when one stop is %s — a stop no colour calculation reads is never skipped', (_label, value) => {
        expect(extractGradientColors(value)).toBeNull();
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

describe('extractColorFromValue — the midpoint of a gradient', () => {
    it('has none when a stop no colour calculation reads stands in the gradient (instead of a midpoint between the others)', () => {
        // CSS puts #000000 at 50 % — skipping 'red' would move it to 0 % and report grey.
        expect(extractColorFromValue('linear-gradient(red, #000000, #ffffff)')).toBeNull();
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
