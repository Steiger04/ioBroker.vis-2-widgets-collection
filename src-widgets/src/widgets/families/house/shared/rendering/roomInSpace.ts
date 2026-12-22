/**
 * Where the gerechnetes Bild of a room is seen from: its window from near, or its place outside.
 *
 * @module widgets/families/house/shared/rendering/roomInSpace
 * @remarks
 * The window is built larger than the drawing has it, so its grain, its edges and its shadows are as fine as they have to
 * be from near; everything about its picture counts in units of that scene. What lies outside is as large as at the house.
 * Pure.
 */
import type { Rect } from '../drawing/places';
import type { Eye, View } from './pictureSpace';

/** The window of the drawing: its glass from 0/0, its y downwards, and the part around it that is always seen. */
export const ROOM_WINDOW: Pick<Rect, 'width' | 'height'> = { width: 92, height: 64 };
export const DRAWN_ROOM_VIEW: Rect = { x: -46, y: -24, width: 184, height: 112 };

/** How many units of the scene one of the drawing is. */
export const ROOM_NEARER = 4;

/** Moves a part of the drawing of the window into its scene: the sill is at the height 0. */
const inScene = ({ x, y, width, height }: Rect): Rect => ({
    x: x * ROOM_NEARER,
    y: (y - ROOM_WINDOW.height) * ROOM_NEARER,
    width: width * ROOM_NEARER,
    height: height * ROOM_NEARER,
});

/** The part of the scene that is always seen, around its middle as in the drawing. */
export const ROOM_VIEW: View = { ...inScene(DRAWN_ROOM_VIEW), keeps: 'xMidYMid' };

/** Where the glass is seen. */
export const ROOM_GLASS: Rect = inScene({ x: 0, y: 0, ...ROOM_WINDOW });

/** Where the eye is before the window: as at the house a little from the right and from above, but closer. */
export const ROOM_EYE: Eye = { x: 620, up: 372, away: 1560 };
