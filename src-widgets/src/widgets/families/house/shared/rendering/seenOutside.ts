/**
 * The light outside, as finely as it makes another picture.
 *
 * @module widgets/families/house/shared/rendering/seenOutside
 */
import type { OutsideDescription } from '../drawing/pictureDescription';

/** The steps the sun moves in: it climbs one in ten minutes at the most, so no more pictures come of it. */
const SUN_STEP = 2.5;

/**
 * The light outside, its sun in steps.
 *
 * @param outside - What it is like outside.
 * @param outside.sun - The height of the sun.
 * @returns It.
 */
export const seenOutside = ({ sun, ...outside }: OutsideDescription): OutsideDescription =>
    sun === undefined ? outside : { ...outside, sun: Math.round(sun / SUN_STEP) * SUN_STEP };
