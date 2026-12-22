/**
 * Colours as they are reckoned with: linear, so light adds up as it does outside.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/tones
 */
import { Color } from 'three';

import type { Tone } from './heap';

const read = new Map<string, Tone>();
const color = new Color();

/**
 * A colour of the drawing as a tone.
 *
 * @param hex - The colour, as a style names it.
 * @returns The tone.
 */
export function toneOf(hex: string): Tone {
    let tone = read.get(hex);
    if (!tone) {
        color.set(hex);
        tone = [color.r, color.g, color.b];
        read.set(hex, tone);
    }
    return tone;
}

/**
 * A tone, lighter or darker.
 *
 * @param tone - The tone.
 * @param factor - How many times as light.
 * @returns It.
 */
export const times = (tone: Tone, factor: number): Tone => [tone[0] * factor, tone[1] * factor, tone[2] * factor];

/**
 * A tone in a coloured light.
 *
 * @param tone - The tone.
 * @param light - The light.
 * @returns It.
 */
export const lit = (tone: Tone, light: Tone): Tone => [tone[0] * light[0], tone[1] * light[1], tone[2] * light[2]];

/**
 * A tone on the way from one to another.
 *
 * @param from - At 0.
 * @param to - At 1.
 * @param share - How far.
 * @returns It.
 */
export const mixed = (from: Tone, to: Tone, share: number): Tone => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    from[2] + (to[2] - from[2]) * share,
];
