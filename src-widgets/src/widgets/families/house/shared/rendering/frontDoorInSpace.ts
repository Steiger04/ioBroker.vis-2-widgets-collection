/**
 * Where the gerechnetes Bild of the front door from near is seen from.
 *
 * @module widgets/families/house/shared/rendering/frontDoorInSpace
 * @remarks
 * The scene is built larger than the drawing: so the grain of its wood, its leaves and its shadows are as fine as they
 * are to be from near. Everything about the picture counts in units of the scene. Pure.
 */
import type { Rect } from '../drawing/places';
import type { Eye } from './pictureSpace';

/** The part of the drawing that is always seen: the door with its window and its lamp, the sill near the lower edge. */
export const DRAWN_FRONT_DOOR: Rect = { x: -128, y: -190, width: 236, height: 234 };

/** How many units of the scene one of the drawing is. */
export const NEARER = 2.5;

/** The same part in the scene. */
export const FRONT_DOOR_VIEW: Rect = {
    x: DRAWN_FRONT_DOOR.x * NEARER,
    y: DRAWN_FRONT_DOOR.y * NEARER,
    width: DRAWN_FRONT_DOOR.width * NEARER,
    height: DRAWN_FRONT_DOOR.height * NEARER,
};

/** Where the eye is: as somebody sees the door who comes up to it, a little from the right. */
export const FRONT_DOOR_EYE: Eye = { x: 190, up: 262, away: 1200 };
