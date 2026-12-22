/**
 * Ways through the scene: from one point to another.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/ways
 */
import type { Kit, Paint, Put, Three } from './Kit';

/**
 * A point on the way from one to another.
 *
 * @param from - At 0.
 * @param to - At 1.
 * @param share - How far.
 * @returns It.
 */
export const onWay = (from: Three, to: Three, share: number): Three => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    from[2] + (to[2] - from[2]) * share,
];

/**
 * Puts a rod from one point to another.
 *
 * @param kit - The kit.
 * @param from - Its foot.
 * @param to - Its top.
 * @param thick - How thick it is.
 * @param paint - Its colour.
 * @param how - How it is put.
 */
export function putRod(
    kit: Kit,
    from: Three,
    to: Three,
    thick: number,
    paint: Paint,
    how: Omit<Put, 'turn'> = {},
): void {
    const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const long = Math.hypot(x, y, z) || 1;
    kit.rod([thick, thick], long, onWay(from, to, 0.5), paint, {
        ...how,
        turn: [Math.atan2(z, y), 0, Math.asin(-x / long)],
    });
}

/**
 * Puts a line of rods.
 *
 * @param kit - The kit.
 * @param points - Its points.
 * @param thick - How thick it is.
 * @param paint - Its colour.
 * @param how - How it is put.
 */
export function putLine(
    kit: Kit,
    points: readonly Three[],
    thick: number,
    paint: Paint,
    how?: Omit<Put, 'turn'>,
): void {
    points.slice(1).forEach((to, index) => putRod(kit, points[index], to, thick, paint, how));
}
