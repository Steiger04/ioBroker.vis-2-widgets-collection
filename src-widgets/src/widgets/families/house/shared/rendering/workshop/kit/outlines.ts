/**
 * Flat outlines: walls with openings cut out of them, and what ends at a slope.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/outlines
 * @remarks
 * An outline is convex and goes against the clock, its y upwards. A wall with windows is taken apart into such pieces, so
 * nothing has to be triangulated. Pure.
 */
import type { Rect } from '../../../drawing/places';

/** A corner of an outline. */
export type Corner = readonly [x: number, y: number];

/** A convex outline. */
export type Outline = readonly Corner[];

/** An opening in a wall, or any upright rectangle, in the space of the scene. */
export interface Opening {
    readonly left: number;
    readonly right: number;
    readonly bottom: number;
    readonly top: number;
}

/**
 * The part of an outline on one side of a line.
 *
 * @param outline - The outline.
 * @param inside - How far a corner lies inside of the line; outside below 0.
 * @returns The part; without corners where nothing is left.
 */
export function clipped(outline: Outline, inside: (corner: Corner) => number): Outline {
    return outline.flatMap((from, index) => {
        const to = outline[(index + 1) % outline.length];
        const [a, b] = [inside(from), inside(to)];
        const share = a / (a - b);
        const crossing: Corner[] =
            a * b < 0 ? [[from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]] : [];
        return a >= 0 ? [from, ...crossing] : crossing;
    });
}

/**
 * The part of an outline between two uprights.
 *
 * @param outline - The outline.
 * @param left - The left one.
 * @param right - The right one.
 * @returns The part.
 */
export const strip = (outline: Outline, left: number, right: number): Outline =>
    clipped(
        clipped(outline, ([x]) => x - left),
        ([x]) => right - x,
    );

/**
 * The part of an outline between two heights.
 *
 * @param outline - The outline.
 * @param bottom - The lower one.
 * @param top - The upper one.
 * @returns The part.
 */
export const layer = (outline: Outline, bottom: number, top: number): Outline =>
    clipped(
        clipped(outline, ([, y]) => y - bottom),
        ([, y]) => top - y,
    );

/**
 * An outline around openings, as pieces without any.
 *
 * @param outline - The outline.
 * @param openings - What is cut out of it; none overlaps another.
 * @returns The pieces.
 */
export function around(outline: Outline, openings: readonly Opening[]): Outline[] {
    const xs = outline.map(([x]) => x);
    const cuts = [...new Set([...openings.flatMap(({ left, right }) => [left, right]), ...xs])]
        .filter(x => x >= Math.min(...xs) && x <= Math.max(...xs))
        .sort((a, b) => a - b);
    return cuts.slice(1).flatMap((right, index) => {
        const left = cuts[index];
        const column = strip(outline, left, right);
        const holes = openings
            .filter(hole => hole.left < right && hole.right > left)
            .sort((a, b) => a.bottom - b.bottom);
        const floors = [-Infinity, ...holes.map(({ top }) => top)];
        const ceilings = [...holes.map(({ bottom }) => bottom), Infinity];
        return floors
            .map((floor, level) => layer(column, Math.max(floor, -1e6), Math.min(ceilings[level], 1e6)))
            .filter(piece => piece.length > 2);
    });
}

/**
 * An upright rectangle of the drawing in the space of the scene.
 *
 * @param rect - The rectangle, its y downwards.
 * @param rect.x - Its left edge.
 * @param rect.y - Its upper edge.
 * @param rect.width - Its width.
 * @param rect.height - Its height.
 * @returns Its edges, upwards.
 */
export const openingOf = ({ x, y, width, height }: Rect): Opening => ({
    left: x,
    right: x + width,
    bottom: -y - height,
    top: -y,
});

/**
 * An upright rectangle as an outline.
 *
 * @param opening - The rectangle.
 * @param opening.left - Its left edge.
 * @param opening.right - Its right edge.
 * @param opening.bottom - Its lower edge.
 * @param opening.top - Its upper edge.
 * @returns The outline.
 */
export const outlineOf = ({ left, right, bottom, top }: Opening): Outline => [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
];

/**
 * What a trim around an opening takes of the boards or the bricks beside it.
 *
 * @param opening - The opening.
 * @param opening.left - Its left edge.
 * @param opening.right - Its right edge.
 * @param opening.bottom - Its lower edge, below which is its sill.
 * @param opening.top - Its upper edge.
 * @returns What is taken.
 */
export const trimmed = ({ left, right, bottom, top }: Opening): Opening => ({
    left: left - 5,
    right: right + 5,
    bottom: bottom - 10,
    top: top + 5,
});
