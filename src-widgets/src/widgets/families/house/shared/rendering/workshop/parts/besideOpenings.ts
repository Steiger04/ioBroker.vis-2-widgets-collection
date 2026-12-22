/**
 * What is beside an opening in the front of a building: free wall, and the walls of the room behind it. Pure.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/besideOpenings
 */
import type { Rect } from '../../../drawing/places';
import type { Opening } from '../kit/outlines';

/** The openings at the height of another, and which of them are to its left and to its right. */
function openingsBeside(own: Rect, others: readonly Rect[]): Readonly<Record<'left' | 'right', readonly Rect[]>> {
    const level = others.filter(({ y, height }) => y < own.y + own.height && y + height > own.y);
    return {
        left: level.filter(({ x, width }) => x + width <= own.x),
        right: level.filter(({ x }) => x >= own.x + own.width),
    };
}

/**
 * How much of the front wall is free beside an opening, up to the next one; a leaf may reach beyond the corner.
 *
 * @param own - The opening.
 * @param others - All of them.
 * @returns How much to each side.
 */
export function freeBeside(own: Rect, others: readonly Rect[]): Readonly<Record<'left' | 'right', number>> {
    const { left, right } = openingsBeside(own, others);
    const most = 1000;
    return {
        left: Math.min(most, ...left.map(({ x, width }) => own.x - x - width)),
        right: Math.min(most, ...right.map(({ x }) => x - own.x - own.width)),
    };
}

/**
 * The walls to both sides of a room: halfway to the next window, or the lamp of one room would be seen in another.
 *
 * @param own - The window of the room.
 * @param others - The windows of all rooms.
 * @param inside - Between the outer walls: no room reaches beyond them.
 * @returns Where they are.
 */
export function wallsAround(
    own: Rect,
    others: readonly Rect[],
    inside: Pick<Opening, 'left' | 'right'>,
): Pick<Opening, 'left' | 'right'> {
    const beside = openingsBeside(own, others);
    const right = own.x + own.width;
    return {
        left: Math.max(inside.left, ...beside.left.map(({ x, width }) => (x + width + own.x) / 2)),
        right: Math.min(inside.right, ...beside.right.map(({ x }) => (x + right) / 2)),
    };
}
