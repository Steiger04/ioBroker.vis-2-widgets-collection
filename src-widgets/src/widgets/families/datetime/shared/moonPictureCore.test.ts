/**
 * The Mondbild as pixels: lit like the phase, upside down in the south, cached per size, hemisphere and phase step.
 *
 * @module widgets/families/datetime/shared/moonPictureCore.test
 */
import { describe, expect, it } from 'vitest';

import {
    mapLevelFor,
    moonPixels,
    MoonPictureCache,
    nightIsSoft,
    pictureKey,
    type MoonMap,
    type MoonMaps,
} from './moonPictureCore';

/** A map of one grey, `w` × `w / 2` texels. */
function flatMap(w: number, grey: number): MoonMap {
    return { w, h: w / 2, px: new Uint8ClampedArray(w * (w / 2) * 4).fill(grey) };
}

/** A plain bright moon without relief. */
const PLAIN: MoonMaps = { color: flatMap(128, 220), height: flatMap(128, 128) };

/** How the dark side looks without earthshine: what a pixel shows that gets no light at all. */
function darkOf(px: Uint8ClampedArray, size: number): number {
    // The middle of a new moon is dark on every map.
    const o = ((size / 2) * size + size / 2) * 4;
    return px[o];
}

/** The share of the disc that is lit: pixels brighter than the dark side, however faintly (Lommel-Seeliger is dim near the terminator). */
function litShare(phase: number, size = 96): number {
    const dark = darkOf(moonPixels({ size, phase: 0, south: false, earthshine: false }, PLAIN), size);
    const px = moonPixels({ size, phase, south: false, earthshine: false }, PLAIN);
    let disc = 0;
    let lit = 0;
    for (let o = 0; o < px.length; o += 4) {
        if (px[o + 3] === 255) {
            disc += 1;
            lit += Number(px[o] > dark + 2);
        }
    }
    return lit / disc;
}

describe('the lit part of the picture', () => {
    // The lit part of the disc is (1 − cos 2πφ) / 2.
    it.each([
        [0.1, 0.095],
        [0.25, 0.5],
        [0.4, 0.905],
        [0.6, 0.905],
        [0.75, 0.5],
        [0.9, 0.095],
    ])('at phase %f is %f of the disc', (phase, share) => {
        expect(Math.abs(litShare(phase) - share)).toBeLessThan(0.03);
    });

    it('is nothing at the new moon and the whole disc at the full moon', () => {
        expect(litShare(0)).toBe(0);
        expect(litShare(0.5)).toBeGreaterThan(0.99);
    });

    it('is on the right while the moon waxes, on the left while it wanes, seen from the north', () => {
        const size = 64;
        const row = (phase: number): number[] => {
            const px = moonPixels({ size, phase, south: false, earthshine: false }, PLAIN);
            const y = size / 2;
            return [px[(y * size + 8) * 4], px[(y * size + size - 9) * 4]];
        };
        const [waxingLeft, waxingRight] = row(0.25);
        const [waningLeft, waningRight] = row(0.75);

        expect(waxingRight).toBeGreaterThan(waxingLeft + 50);
        expect(waningLeft).toBeGreaterThan(waningRight + 50);
    });

    it('lights the dark side with earthshine, that of a crescent most, and leaves it black without', () => {
        const size = 64;
        // A point on the dark side, left of the middle.
        const at = ((size / 2) * size + 12) * 4;
        const dark = (phase: number, earthshine: boolean): number =>
            moonPixels({ size, phase, south: false, earthshine }, PLAIN)[at];

        expect(dark(0.05, true)).toBeGreaterThan(dark(0.25, true) + 3);
        expect(dark(0.25, true)).toBeGreaterThan(15);
        expect([dark(0.05, false), dark(0.25, false)]).toEqual([0, 0]);
    });

    it('is a disc: the corners stay transparent', () => {
        const px = moonPixels({ size: 32, phase: 0.5, south: false, earthshine: true }, PLAIN);

        expect(px[3]).toBe(0);
        expect(px[px.length - 1]).toBe(0);
    });
});

describe('the side without light', () => {
    const size = 64;
    const middle = ((size / 2) * size + size / 2) * 4;
    const want = { size, south: false, earthshine: false };

    it('covers what lies behind it fully, unless it is soft', () => {
        const deep = moonPixels({ ...want, phase: 0 }, PLAIN);

        expect(deep[middle + 3]).toBe(255);
        expect(moonPixels({ ...want, phase: 0, softNight: false }, PLAIN)).toEqual(deep);
    });

    it('shows the surface dimmed and covers to 80 % when soft, as on a light card', () => {
        const soft = moonPixels({ ...want, phase: 0, softNight: true }, PLAIN);

        expect(Math.abs(soft[middle + 3] - 0.8 * 255)).toBeLessThanOrEqual(1);
    });

    it('shows the seas and craters on a soft night side at 30 % of their contrast', () => {
        const night = (grey: number): number =>
            moonPixels(
                { ...want, phase: 0, softNight: true },
                { color: flatMap(128, grey), height: flatMap(128, 128) },
            )[middle];

        // At 45 % of the brightness, 30 % of the difference of the surface.
        expect(Math.abs(night(200) - night(100) - 100 * 0.3 * 0.45)).toBeLessThanOrEqual(1);
    });

    it('leaves the lit side as it is when soft', () => {
        const deep = moonPixels({ ...want, phase: 0.5 }, PLAIN);
        const soft = moonPixels({ ...want, phase: 0.5, softNight: true }, PLAIN);

        expect([...soft.subarray(middle, middle + 4)]).toEqual([...deep.subarray(middle, middle + 4)]);
    });
});

describe('whether the side without light is soft', () => {
    it('is on a light card, by the theme or by a surface of its own', () => {
        expect(nightIsSoft('card', 'light')).toBe(true);
        expect(nightIsSoft('card', 'dark', true)).toBe(true);
    });

    it('is not on a dark card, by the theme or by a surface of its own', () => {
        expect(nightIsSoft('card', 'dark')).toBe(false);
        expect(nightIsSoft('card', 'light', false)).toBe(false);
    });

    it('is not in the sky, whatever the card', () => {
        expect(nightIsSoft('sky', 'light')).toBe(false);
        expect(nightIsSoft('sky', 'dark', true)).toBe(false);
    });
});

describe('in the southern hemisphere', () => {
    it('is the northern picture turned by 180°', () => {
        // A map that differs everywhere, so a turn shows.
        const color = flatMap(128, 0);
        const height = flatMap(128, 128);
        for (let o = 0; o < color.px.length; o += 4) {
            const texel = o / 4;
            color.px[o] = (texel * 7) % 256;
            color.px[o + 1] = (texel >> 7) * 4;
            color.px[o + 2] = texel % 128;
            height.px[o] = (texel * 13) % 256;
        }
        const size = 40;
        const want = { size, phase: 0.3, earthshine: true };
        const north = moonPixels({ ...want, south: false }, { color, height });
        const south = moonPixels({ ...want, south: true }, { color, height });

        for (let y = 0; y < size; y += 1) {
            for (let x = 0; x < size; x += 1) {
                const turned = ((size - 1 - y) * size + (size - 1 - x)) * 4;
                expect([...south.subarray((y * size + x) * 4, (y * size + x) * 4 + 4)]).toEqual([
                    ...north.subarray(turned, turned + 4),
                ]);
            }
        }
        // Lit on the left: in the south the waxing moon stands the other way round.
        expect(south[((size / 2) * size + 4) * 4]).toBeGreaterThan(south[((size / 2) * size + size - 5) * 4]);
    });
});

describe('the key of a picture', () => {
    const base = { size: 30, south: false, phase: 0.2, earthshine: true };

    it('is the same within a phase step of 1/500', () => {
        expect(pictureKey({ ...base, phase: 0.2009 })).toBe(pictureKey(base));
        expect(pictureKey({ ...base, phase: 0.2011 })).not.toBe(pictureKey(base));
    });

    it('wraps round at the new moon', () => {
        expect(pictureKey({ ...base, phase: 0.9995 })).toBe(pictureKey({ ...base, phase: 0 }));
    });

    it('changes with size, hemisphere, earthshine and the soft night side', () => {
        const keys = [
            base,
            { ...base, size: 31 },
            { ...base, south: true },
            { ...base, earthshine: false },
            { ...base, softNight: true },
        ].map(pictureKey);

        expect(new Set(keys).size).toBe(5);
    });

    it('draws the picture of a step at the step, not at the phase it was asked for', () => {
        const at = (phase: number): Uint8ClampedArray =>
            moonPixels({ size: 24, phase, south: false, earthshine: true }, PLAIN);

        expect(at(0.2009)).toEqual(at(0.2));
    });
});

describe('the cache of pictures', () => {
    it('keeps what it got', () => {
        const cache = new MoonPictureCache<string>(3);
        cache.set('a', 'A');

        expect(cache.get('a')).toBe('A');
        expect(cache.has('b')).toBe(false);
    });

    it('forgets the longest unused picture beyond its bound', () => {
        const cache = new MoonPictureCache<string>(2);
        cache.set('a', 'A');
        cache.set('b', 'B');
        // Used again: now b is the oldest.
        cache.get('a');
        cache.set('c', 'C');

        expect([cache.has('a'), cache.has('b'), cache.has('c')]).toEqual([true, false, true]);
    });
});

describe('the map level of a size', () => {
    it.each([
        [8, 'tiny'],
        [39, 'tiny'],
        [40, 'small'],
        [128, 'small'],
        [129, 'large'],
        [600, 'large'],
    ])('%i device px come from the %s map', (size, level) => {
        expect(mapLevelFor(size)).toBe(level);
    });
});
