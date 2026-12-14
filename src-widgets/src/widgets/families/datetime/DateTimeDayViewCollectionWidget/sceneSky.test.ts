/**
 * The Szenenhimmel and the sun disc of the Horizont: what a sky of a sun's height looks like in a direction.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/sceneSky.test
 */
import { describe, expect, it } from 'vitest';

import { sceneSkyColor, sceneSkyPixels, sunDiscOf } from './sceneSky';

/** The sun in the south, at a height. */
const sunAt = (height: number): { height: number; azimuth: number } => ({ height, azimuth: 180 });

describe('the Szenenhimmel', () => {
    it('is blue by day, high up and low', () => {
        for (const view of [
            { height: 60, azimuth: 0 },
            { height: 20, azimuth: 90 },
        ]) {
            const [r, g, b] = sceneSkyColor(sunAt(40), view);
            expect(b).toBeGreaterThan(r + 40);
            expect(b).toBeGreaterThan(g);
            expect(b).toBeGreaterThan(150);
        }
    });

    it('glows red at the horizon under a setting sun, towards it', () => {
        const [r, g, b] = sceneSkyColor(sunAt(0), { height: 1, azimuth: 180 });

        expect(r).toBeGreaterThan(b + 40);
        expect(r).toBeGreaterThan(g);
    });

    it('is blue in the blue hour, high up', () => {
        const [r, , b] = sceneSkyColor(sunAt(-5), { height: 50, azimuth: 0 });

        expect(b).toBeGreaterThan(r);
    });

    it('is blue, not black, in the dusk opposite the sun, with a pink belt low above the horizon', () => {
        const at = (height: number): [number, number, number] => [...sceneSkyColor(sunAt(-3), { height, azimuth: 0 })];
        const [high, belt] = [at(45), at(11)];

        expect(Math.max(...high)).toBeGreaterThan(60);
        expect(high[2]).toBeGreaterThan(high[0] + 20);
        // The belt is redder than the sky above it.
        expect(belt[0] - belt[1]).toBeGreaterThan(high[0] - high[1]);
        expect(belt[0]).toBeGreaterThan(belt[1]);
    });

    it('stays golden round a low sun: no channel runs dry', () => {
        for (const height of [2, 5, 10, 15]) {
            const [r, g, b] = sceneSkyColor(sunAt(height), { height, azimuth: 180 });
            expect(Math.min(r, g, b)).toBeGreaterThan(60);
        }
    });

    it('is dark by night', () => {
        for (const view of [
            { height: 70, azimuth: 0 },
            { height: 2, azimuth: 180 },
        ]) {
            expect(Math.max(...sceneSkyColor(sunAt(-30), view))).toBeLessThan(40);
        }
    });

    it('is darker by night than in the blue hour, and darker there than by day', () => {
        const light = (height: number): number =>
            sceneSkyColor(sunAt(height), { height: 30, azimuth: 0 }).reduce((sum, one) => sum + one, 0);

        expect(light(-30)).toBeLessThan(light(-6));
        expect(light(-6)).toBeLessThan(light(30));
    });

    it('is painted as RGBA pixels, row by row, opaque', () => {
        const px = sceneSkyPixels(sunAt(30), 4, 2, (x, y) => ({ height: 60 - 50 * y, azimuth: 90 * x }));

        expect(px).toHaveLength(4 * 2 * 4);
        expect([...px.filter((_, i) => i % 4 === 3)]).toEqual(Array(8).fill(255));
        // The pixel at the top left is the colour of its direction, give or take the dither.
        const top = sceneSkyColor(sunAt(30), { height: 60 - 50 * 0.25, azimuth: 90 * 0.125 });
        [0, 1, 2].forEach(c => expect(Math.abs(px[c] - top[c])).toBeLessThanOrEqual(1));
    });
});

describe('the sun disc', () => {
    it('is white high in the sky, round', () => {
        const { color, flat, shown } = sunDiscOf(50);

        expect(shown).toBe(true);
        expect(Math.min(...color)).toBeGreaterThan(235);
        expect(flat).toBeGreaterThan(0.99);
    });

    it('is red and flattened at the horizon', () => {
        const { color, flat, shown } = sunDiscOf(0);
        const [r, g, b] = color;

        expect(shown).toBe(true);
        expect(r).toBeGreaterThan(g);
        expect(g).toBeGreaterThan(b);
        expect(r - b).toBeGreaterThan(100);
        expect(flat).toBeLessThan(0.9);
    });

    it('is gone well below the horizon', () => {
        expect(sunDiscOf(-3).shown).toBe(false);
    });
});
