/**
 * The colours of the sky over the height of the sun.
 *
 * @module widgets/families/datetime/shared/sky.test
 */
import { describe, expect, it } from 'vitest';

import { channelsOf } from '@/lib/helper/colorDerivation';
import { skyAt, skyColorAt } from './sky';

const channels = (color: string): number[] => {
    const { r, g, b } = channelsOf(color) ?? { r: NaN, g: NaN, b: NaN };
    return [r, g, b];
};

describe('the sky', () => {
    it.each([
        ['night', -90, '#1a2868', '#24388c'],
        ['night', -15, '#1a2868', '#24388c'],
        ['day', 10, '#3c8ce0', '#62acf0'],
        ['day', 90, '#3c8ce0', '#62acf0'],
    ])('is that of the %s with the sun at %d degrees', (_name, height, top, low) => {
        expect(channels(skyAt(height).top)).toEqual(channels(top));
        expect(channels(skyAt(height).low)).toEqual(channels(low));
    });

    it('is red at the horizon while the sun is near it', () => {
        for (const height of [-4, -0.833, 1]) {
            const [red, , blue] = channels(skyAt(height).low);
            expect(red).toBeGreaterThan(2 * blue);
        }
    });

    it('never jumps', () => {
        const colors = Array.from({ length: 1801 }, (_, i) => skyAt(-90 + i / 10)).map(({ top, low }) => [
            ...channels(top),
            ...channels(low),
        ]);
        const steps = colors.slice(1).flatMap((color, i) => color.map((one, c) => Math.abs(one - colors[i][c])));

        expect(Math.max(...steps)).toBeLessThan(6);
    });
});

describe('the colour of the sky at a moment', () => {
    const BERLIN = { latitude: 52.52, longitude: 13.405 };

    it.each([
        ['day at noon', '2026-09-04T12:05Z', 'rgba(98, 172, 240, 0.9)'],
        ['night at 23:30', '2026-09-04T21:30Z', 'rgba(36, 56, 140, 0.9)'],
    ])('is the low tone of the %s, nine tenths strong', (_case, at, color) => {
        expect(skyColorAt(Date.parse(at), BERLIN)).toBe(color);
    });

    it('is red at the sunset', () => {
        const [red, , blue] = channels(skyColorAt(Date.parse('2026-09-04T17:48Z'), BERLIN));
        expect(red).toBeGreaterThan(2 * blue);
    });
});
