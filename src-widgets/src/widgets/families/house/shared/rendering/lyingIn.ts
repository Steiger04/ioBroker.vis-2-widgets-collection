/**
 * Where a part of the picture's plane lies in the element that shows another part of it.
 *
 * @module widgets/families/house/shared/rendering/lyingIn
 */
import type { CSSProperties } from 'react';

import type { Rect } from '../drawing/places';

/**
 * Lays a part of the plane over a box: in shares, so one that was made for the box fills it to the pixel, and one of
 * another size keeps the house where it is.
 *
 * @param box - The part the box shows.
 * @param part - The part that is laid over it.
 * @param part.x - Its left edge.
 * @param part.y - Its upper edge.
 * @param part.width - Its width.
 * @param part.height - Its height.
 * @returns The styles for it.
 */
export const lyingIn = (box: Rect, { x, y, width, height }: Rect): CSSProperties => ({
    position: 'absolute',
    left: `${((x - box.x) / box.width) * 100}%`,
    top: `${((y - box.y) / box.height) * 100}%`,
    width: `${(width / box.width) * 100}%`,
    height: `${(height / box.height) * 100}%`,
});
