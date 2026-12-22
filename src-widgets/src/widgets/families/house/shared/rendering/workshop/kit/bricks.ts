/**
 * Masonry: a wall of single bricks before its mortar.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/bricks
 */
import type { Kit } from './Kit';
import { trimmed, type Opening } from './outlines';

/** A brick with its joint, how far it stands before the mortar, and the shortest there is. */
const BRICK = { long: 27, high: 9.2, joint: 1.3, thick: 3, least: 8 } as const;

/** What of a course is free of openings. */
function freeIn({ left, right }: Opening, holes: readonly Opening[], middle: number): (readonly [number, number])[] {
    let free: (readonly [number, number])[] = [[left, right]];
    for (const hole of holes.filter(({ bottom, top }) => bottom < middle && top > middle)) {
        free = free.flatMap(([from, to]) =>
            [[from, Math.min(to, hole.left)] as const, [Math.max(from, hole.right), to] as const].filter(
                ([a, b]) => b - a > 1,
            ),
        );
    }
    return free;
}

/**
 * Puts the bricks of a wall that faces the eye, each course half a brick beside the one below.
 *
 * @param kit - The kit.
 * @param wall - The wall.
 * @param holes - The openings in it.
 * @param front - The depth of the mortar.
 * @param color - The colour of the bricks; no two are alike.
 */
export function putBricks(kit: Kit, wall: Opening, holes: readonly Opening[], front: number, color: string): void {
    const { long, high, joint, thick, least } = BRICK;
    const courses = Math.max(1, Math.round((wall.top - wall.bottom) / high));
    const each = (wall.top - wall.bottom) / courses;
    const frames = holes.map(trimmed);
    for (let course = 0; course < courses; course++) {
        const y = wall.bottom + (course + 0.5) * each;
        const shift = course % 2 ? long / 2 : 0;
        for (const [from, to] of freeIn(wall, frames, y)) {
            const first = Math.ceil((from - wall.left - shift) / long);
            const count = Math.max(0, Math.ceil((to - wall.left - shift) / long) - first);
            const joints = Array.from({ length: count }, (_, index) => wall.left + shift + (first + index) * long);
            // No slivers beside a window: the brick next to one is a little longer.
            const ends = [from, ...joints.filter(at => at - from > least && to - at > least), to];
            ends.slice(1).forEach((right, index) => {
                const left = ends[index];
                kit.box([1, 1, 1], [(left + right) / 2, y, front], kit.varied(color, 0.13), {
                    of: 'plaster',
                    soft: 0,
                    stretch: [right - left - joint, each - joint, thick],
                });
            });
        }
    }
}
