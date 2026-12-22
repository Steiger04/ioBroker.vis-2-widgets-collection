/**
 * The glow around what shines: light in the air, which no surface throws back.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/glow
 */
import type { Kit, Three } from './Kit';
import { shape } from './shapes';
import { toneOf } from './tones';

/** The amber around a lamp. */
export const AMBER = '#ffb455';

/**
 * Puts a glow: strongest in its middle and gone at its edge.
 *
 * @param kit - The kit.
 * @param at - Its middle.
 * @param radius - How far it reaches.
 * @param color - Its colour.
 * @param strength - How solid it is in the middle, 0 to 1.
 * @param lies - Whether it lies on the ground instead of standing before the eye.
 */
export function putGlow(kit: Kit, at: Three, radius: number, color: string, strength: number, lies = false): void {
    const [red, green, blue] = toneOf(color);
    kit.put(
        shape('sheet', 2 * radius, 2 * radius, 16, 16),
        at,
        corner => {
            const far = Math.hypot(corner.x - at[0], corner.y - at[1], corner.z - at[2]) / radius;
            const share = Math.max(0, 1 - far);
            return [red, green, blue, strength * share ** 2.2];
        },
        { of: 'pane', ...(lies ? { turn: [-Math.PI / 2, 0, 0] } : {}) },
    );
}
