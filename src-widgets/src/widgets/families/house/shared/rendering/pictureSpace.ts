/**
 * The space of a gerechnetes Bild: where the eye is, and where what stands in depth is seen.
 *
 * @module widgets/families/house/shared/rendering/pictureSpace
 * @remarks
 * The picture is a window: its plane is the depth 0, where the front wall of a house stands, and the eye looks straight
 * at it from before it. So what lies in that plane is seen exactly where the drawing has it, in the same units, however
 * far to the side or above the eye is; only what stands before or behind it moves. A box shows a cutout of the plane, and
 * a larger one shows more of it: nothing in the picture moves with the size.
 *
 * Measures are those of the drawing (`places`): x to the right, y downwards with the ground at 0. Depth counts towards
 * the eye. The scene itself has its y upwards. Pure, and all there is of the space outside of the workshop.
 */
import type { Rect } from '../drawing/places';

/** Where the eye is: to the right, above the ground, and before the plane of the picture. */
export interface Eye {
    readonly x: number;
    readonly up: number;
    readonly away: number;
}

/**
 * The part of a picture that is always seen, and where it stands in a box of another shape: by itself in the middle, on
 * the lower edge.
 */
export interface View extends Rect {
    readonly keeps?: 'xMinYMax' | 'xMidYMax' | 'xMidYMid';
}

/** The size of a box in px. */
export interface BoxSize {
    readonly width: number;
    readonly height: number;
}

/**
 * Where an upright rectangle is seen that faces the eye at a depth.
 *
 * @param eye - Where the eye is.
 * @param at - The rectangle as it stands there.
 * @param depth - How far before the plane it stands; behind it below 0.
 * @returns The rectangle on the plane.
 */
export function seenAt(eye: Eye, at: Rect, depth: number): Rect {
    const nearer = eye.away / (eye.away - depth);
    return {
        x: eye.x + (at.x - eye.x) * nearer,
        y: -eye.up + (at.y + eye.up) * nearer,
        width: at.width * nearer,
        height: at.height * nearer,
    };
}

/**
 * How large a unit of the drawing is in a box.
 *
 * @param view - What is always seen.
 * @param box - The size of the box.
 * @returns The unit in px.
 */
const unitIn = (view: Rect, box: BoxSize): number => Math.min(box.width / view.width, box.height / view.height);

/**
 * The part of the plane a box shows: the view as large as it fits, where it keeps to, and what is around it to every edge.
 * The same rule as the stage of a drawing has (`DrawingStage`) and the `preserveAspectRatio` of an `svg`.
 *
 * @param view - What is always seen.
 * @param box - The size of the box.
 * @returns The part.
 */
export function cutoutOf(view: View, box: BoxSize): Rect {
    const unit = unitIn(view, box);
    const width = box.width / unit;
    const height = box.height / unit;
    const { keeps } = view;
    return {
        x: keeps === 'xMinYMax' ? view.x : view.x + (view.width - width) / 2,
        y: view.y + (view.height - height) * (keeps === 'xMidYMid' ? 0.5 : 1),
        width,
        height,
    };
}
