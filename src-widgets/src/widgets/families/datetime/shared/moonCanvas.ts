/**
 * The maps of the moon read into pixels, and a Mondbild made into an image: what the Mondbild needs of the browser.
 *
 * @module widgets/families/datetime/shared/moonCanvas
 * @remarks
 * The maps are the CGI Moon Kit of NASA's Scientific Visualization Studio, visualization 4720 (colour map
 * `lroc_color_poles_1k`, height map `ldem_3_8bit`), inlined as data URIs: nothing is loaded from the web. The two
 * reduced levels (256 × 128 and 128 × 64, made from the 1K maps) travel with this module; the 1K maps come in a
 * part of their own, loaded the first time a large picture needs them.
 */
import type { MapLevel, MoonMap, MoonMaps } from './moonPictureCore';
import color128 from './moonMaps/color-128.jpg?inline';
import color256 from './moonMaps/color-256.jpg?inline';
import height128 from './moonMaps/height-128.jpg?inline';
import height256 from './moonMaps/height-256.jpg?inline';

/** The maps of a level, as data URIs. */
interface MapSources {
    readonly color: string;
    readonly height: string;
}

/** Where the maps of each level come from. */
const SOURCES: Readonly<Record<MapLevel, () => Promise<MapSources>>> = {
    tiny: () => Promise.resolve({ color: color128, height: height128 }),
    small: () => Promise.resolve({ color: color256, height: height256 }),
    // A part of its own. Should a host not load it, the import goes static at the top of this module and this line
    // returns its maps.
    large: () => import('./moonMapsLarge').then(({ LARGE_MOON_MAPS }) => LARGE_MOON_MAPS),
};

/** The maps of each level, read once. */
const read = new Map<MapLevel, Promise<MoonMaps>>();

/** A canvas of a size with its 2D context; fails where there is none. */
function canvasOf(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
        throw new Error('no 2D canvas');
    }
    return [canvas, context];
}

/** A map from its data URI, as pixels. */
async function decode(source: string): Promise<MoonMap> {
    const image = new Image();
    image.src = source;
    await image.decode();
    const { naturalWidth: w, naturalHeight: h } = image;
    const [, context] = canvasOf(w, h);
    context.drawImage(image, 0, 0);
    return { w, h, px: context.getImageData(0, 0, w, h).data };
}

/**
 * The maps of a level, read once.
 *
 * @param level - The level.
 * @returns The maps; rejected where the browser cannot read them.
 */
export function loadMoonMaps(level: MapLevel): Promise<MoonMaps> {
    let maps = read.get(level);
    if (!maps) {
        maps = SOURCES[level]().then(async ({ color, height }) => {
            const [colorMap, heightMap] = await Promise.all([decode(color), decode(height)]);
            return { color: colorMap, height: heightMap };
        });
        read.set(level, maps);
    }
    return maps;
}

/**
 * A Mondbild as an image.
 *
 * @param px - Its RGBA pixels.
 * @param size - Its width and height, in px.
 * @returns A PNG data URI.
 */
export function encodePicture(px: Uint8ClampedArray<ArrayBuffer>, size: number): string {
    const [canvas, context] = canvasOf(size, size);
    context.putImageData(new ImageData(px, size, size), 0, 0);
    return canvas.toDataURL('image/png');
}
