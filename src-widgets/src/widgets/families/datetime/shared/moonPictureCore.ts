/**
 * The Mondbild as pixels: the NASA map of the moon on a sphere, lit from the sun's direction (ADR-0145 Nr. 6).
 *
 * @module widgets/families/datetime/shared/moonPictureCore
 * @remarks
 * The maps are the colour map (`lroc_color_poles_1k`) and the height map (`ldem_3_8bit`) of the CGI Moon Kit,
 * NASA's Scientific Visualization Studio, visualization 4720. An orthographic sphere is read from the
 * equirectangular maps; the light is Lommel-Seeliger with some Lambert, the height map casts relief where the light
 * grazes, the side without light lies in earthshine, brightest on a crescent, and in the southern hemisphere the picture stands upside down. Pure: the maps
 * come in as pixels, the picture goes out as pixels; reading the maps and showing the picture is the React hull's.
 */

/** A map as RGBA pixels, `w` × `h` texels; the height map is grey, read from its red channel. */
export interface MoonMap {
    readonly w: number;
    readonly h: number;
    readonly px: Uint8ClampedArray;
}

/** The colour map and the height map of one level, of the same size. */
export interface MoonMaps {
    readonly color: MoonMap;
    readonly height: MoonMap;
}

/** What picture is wanted. */
export interface MoonPictureWant {
    /** Its width and height, in device px. */
    readonly size: number;
    /** The phase, from 0, the new moon, over 0.5, the full moon, to the next new moon. */
    readonly phase: number;
    /** Whether it is seen from the southern hemisphere, where it stands the other way round. */
    readonly south: boolean;
    /** Whether the side without sunlight is lit faintly by the earth; else it is black. */
    readonly earthshine: boolean;
    /**
     * Whether the side without light is soft, as on a light card, where a side of full night would stand as a hole:
     * it shows the surface dimmed and only partly covers what lies behind it; by default it is full night.
     */
    readonly softNight?: boolean;
}

/** The steps of the phase a picture is drawn for: one cycle in 500. */
export const PHASE_STEPS = 500;

/** The width of the map the relief strength is measured for. */
const RELIEF_WIDTH = 1024;

/** What part of its colour the surface shows in the light of the earth, in RGB: faint and cool, like the earth. */
const EARTHLIT = [0.19, 0.215, 0.27] as const;

/** How much of what lies behind a soft side without light covers. */
const SOFT_NIGHT_COVER = 0.8;

/** How bright a soft side without light shows the surface, so its seas and craters stay to be seen. */
const SOFT_NIGHT_SURFACE = 0.45;

/** How much of their contrast the seas and craters keep on a soft side without light: they show, but quietly. */
const SOFT_NIGHT_DETAIL = 0.3;

/** The mean colour of the colour map, in RGB: what the seas and craters of a soft night side vary round. */
const SURFACE_MEAN = [153, 151, 145] as const;

/**
 * Whether the side without light of a Mondbild is soft: on a light card only, where a side of full night would stand
 * as a hole; the sky it stands in elsewhere it covers.
 *
 * @param ground - What it stands on.
 * @param mode - The mode of the theme, which decides on a card like every other.
 * @param surfaceIsLight - On a surface of the widget's own, whether that is light; none: the card is like every other.
 * @returns Whether it is soft.
 */
export function nightIsSoft(ground: 'card' | 'sky', mode: 'light' | 'dark', surfaceIsLight?: boolean): boolean {
    return ground === 'card' && (surfaceIsLight ?? mode === 'light');
}

/** The level of the maps a picture comes from. */
export type MapLevel = 'tiny' | 'small' | 'large';

/**
 * The map level for a size: under 40 device px the smallest (less aliasing), up to 128 the small one, above it the
 * 1K maps.
 *
 * @param size - The size of the picture, in device px.
 * @returns The level.
 */
export function mapLevelFor(size: number): MapLevel {
    if (size < 40) {
        return 'tiny';
    }
    return size <= 128 ? 'small' : 'large';
}

/**
 * The step of a phase.
 *
 * @param phase - The phase.
 * @returns From 0 to {@link PHASE_STEPS} − 1; the phase just before a new moon has the step of the new moon.
 */
export function phaseStepOf(phase: number): number {
    const step = Math.round((phase - Math.floor(phase)) * PHASE_STEPS);
    return step % PHASE_STEPS;
}

/**
 * The key a picture is cached by: its size, hemisphere, earthshine, night side and phase step.
 *
 * @param want - The picture.
 * @returns The key.
 */
export function pictureKey(want: MoonPictureWant): string {
    const { size, phase, south, earthshine, softNight = false } = want;
    return `${size}:${Number(south)}:${Number(earthshine)}:${Number(softNight)}:${phaseStepOf(phase)}`;
}

/**
 * The picture of the moon, drawn at the phase step the phase falls in.
 *
 * @param want - The picture.
 * @param maps - The maps it is read from.
 * @returns `size` × `size` RGBA pixels, transparent outside the disc; a soft side without light partly transparent.
 */
export function moonPixels(want: MoonPictureWant, maps: MoonMaps): Uint8ClampedArray<ArrayBuffer> {
    const { size, phase, south, earthshine, softNight = false } = want;
    const cover = softNight ? SOFT_NIGHT_COVER : 1;
    const { color, height } = maps;
    const out = new Uint8ClampedArray(size * size * 4);
    const r = size / 2;
    const { w, h } = color;
    // Light from the sun: phase 0.25 is lit on the right, seen from the north.
    const angle = (2 * Math.PI * phaseStepOf(phase)) / PHASE_STEPS;
    const sunX = Math.sin(angle);
    const sunZ = -Math.cos(angle);
    const lit = (1 - Math.cos(angle)) / 2;
    const earth = earthshine && lit < 0.35 ? ((0.35 - lit) / 0.35) * 0.06 : 0;
    // A height step across a larger texel is a gentler slope.
    const relief = w / RELIEF_WIDTH;
    const heightAt = (u: number, v: number): number =>
        height.px[(Math.min(h - 1, Math.max(0, v)) * w + ((u + w) % w)) * 4];

    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const X = (x + 0.5 - r) / r;
            const Y = (r - y - 0.5) / r;
            const q = X * X + Y * Y;
            if (q > 1) {
                continue;
            }
            const Z = Math.sqrt(1 - q);
            const lat = Math.asin(Y);
            const lon = Math.atan2(X, Z);
            const u = Math.min(w - 1, Math.trunc((lon / (2 * Math.PI) + 0.5) * w));
            const v = Math.min(h - 1, Math.trunc((0.5 - lat / Math.PI) * h));
            const mu0 = X * sunX + Z * sunZ;
            let light = 0;
            if (mu0 > -0.03) {
                const m0 = Math.max(mu0, 0.001);
                // Lommel-Seeliger with some Lambert, softly to nothing just beyond the terminator.
                light = 0.8 * ((2 * m0) / (m0 + Z)) + 0.35 * m0;
                light *= Math.min(1, (mu0 + 0.03) / 0.08);
                // The slope of the ground along the light: strong where the light grazes.
                const east = heightAt(u + 1, v) - heightAt(u - 1, v);
                const north = heightAt(u, v - 1) - heightAt(u, v + 1);
                const cosLon = Math.cos(lon);
                const sinLon = Math.sin(lon);
                const cosLat = Math.max(0.2, Math.cos(lat));
                const along =
                    (((east / cosLat) * (cosLon * sunX - sinLon * sunZ) -
                        north * Math.sin(lat) * (sinLon * sunX + cosLon * sunZ)) *
                        relief) /
                    255;
                const near = 1 - Math.min(1, m0 / 0.35);
                light *= Math.max(0.35, Math.min(1.5, 1 - along * (2.2 + 9 * near)));
            }
            light = light * 1.05 + earth;
            light *= 0.84 + 0.16 * Math.sqrt(Z);
            const night = 1 - Math.min(1, light * 3);
            // A soft night side shows the surface dimmed and lets the rest of what lies behind through; laid over it,
            // the pixel is the same.
            const opacity = 1 - night * (1 - cover);
            const shade = night * cover;
            const t = (v * w + u) * 4;
            // The earth stands behind the viewer: the surface is dimmer towards the limb.
            const earthlit = earthshine ? 0.35 + 0.65 * Z : 0;
            // In the south the whole picture turns round.
            const o = (south ? (size - 1 - y) * size + (size - 1 - x) : y * size + x) * 4;
            for (let c = 0; c < 3; c += 1) {
                const dark = softNight
                    ? (SURFACE_MEAN[c] + (color.px[t + c] - SURFACE_MEAN[c]) * SOFT_NIGHT_DETAIL) * SOFT_NIGHT_SURFACE
                    : color.px[t + c] * EARTHLIT[c] * earthlit;
                out[o + c] = (color.px[t + c] * light + dark * shade) / opacity;
            }
            out[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(q)) * r * 1.5) * opacity;
        }
    }
    return out;
}

/**
 * A bounded cache of pictures: beyond its bound it forgets the one unused the longest.
 *
 * @template T - What a picture is kept as.
 */
export class MoonPictureCache<T> {
    readonly #pictures = new Map<string, T>();

    /** @param bound - How many pictures it keeps. */
    constructor(private readonly bound: number) {}

    /** Whether it has the picture of a key. */
    has(key: string): boolean {
        return this.#pictures.has(key);
    }

    /** The picture of a key, now the one used last; nothing if it has none. */
    get(key: string): T | undefined {
        const picture = this.#pictures.get(key);
        if (picture !== undefined) {
            this.#pictures.delete(key);
            this.#pictures.set(key, picture);
        }
        return picture;
    }

    /** Keeps a picture. */
    set(key: string, picture: T): void {
        this.#pictures.delete(key);
        this.#pictures.set(key, picture);
        if (this.#pictures.size > this.bound) {
            this.#pictures.delete(this.#pictures.keys().next().value!);
        }
    }
}
