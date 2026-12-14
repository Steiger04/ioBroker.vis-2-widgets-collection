/**
 * The 1K maps of the moon, for large Mondbilder only: a part of its own, loaded when a picture needs it
 * (ADR-0145 Nr. 7).
 *
 * @module widgets/families/datetime/shared/moonMapsLarge
 * @remarks
 * CGI Moon Kit, NASA's Scientific Visualization Studio, visualization 4720: the LROC colour map
 * `lroc_color_poles_1k` and the LOLA height map `ldem_3_8bit`, 1024 × 512, inlined as data URIs (no binary asset
 * reaches the host as a file).
 */
import color from './moonMaps/color-1k.jpg?inline';
import height from './moonMaps/height-1k.jpg?inline';

/** The colour map and the height map, as data URIs. */
export const LARGE_MOON_MAPS = { color, height } as const;
