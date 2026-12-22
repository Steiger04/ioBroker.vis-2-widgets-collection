/**
 * Where the gerechnetes Bild of a room is seen from: its window from near, or its place outside.
 *
 * @module widgets/families/house/shared/rendering/roomInSpace
 * @remarks
 * The window is built larger than the drawing has it, so its grain, its edges and its shadows are as fine as they have to
 * be from near; everything about its picture counts in units of that scene. What lies outside is as large as at the house.
 * Pure.
 */
import type { Interior, OutdoorArea, Rect } from '../drawing/places';
import { HOUSE_EYE } from './houseInSpace';
import type { Eye, View } from './pictureSpace';

/** The window of the drawing: its glass from 0/0, its y downwards, and the part around it that is always seen. */
export const ROOM_WINDOW: Pick<Rect, 'width' | 'height'> = { width: 92, height: 64 };
export const DRAWN_ROOM_VIEW: Rect = { x: -46, y: -24, width: 184, height: 112 };

/** The interiors behind a wall of wood, as in the gable of the drawn house. */
export const IN_WOOD: ReadonlySet<Interior> = new Set<Interior>(['study', 'children', 'bath']);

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

/** How a room is seen from near. */
export interface NearRoom {
    readonly eye: Eye;
    readonly view: View;
    /** What of the picture is the room: its glass, or the ground it takes. */
    readonly area: Rect;
}

/** A window. */
export const NEAR_WINDOW_ROOM: NearRoom = { eye: ROOM_EYE, view: ROOM_VIEW, area: ROOM_GLASS };

/** Where the wall ends the terrace is at: there the trees of the house stand behind it as those of the drawing do. */
const TERRACE_WALL = 275;

/** The garden, where it is beside the house. */
const GARDEN = { x: 310, y: -60, width: 230, height: 106 } as const;

/** The places outside: each where it lies at a house, so the same land is around them. */
export const NEAR_PLACES: Readonly<Record<OutdoorArea['make'], NearRoom>> = {
    pergola: {
        // Further to the side than before the house, for the door in the wall, and lower, for the sky.
        eye: { x: 640, up: 132, away: 1500 },
        view: { x: TERRACE_WALL - 32, y: -190, width: 262, height: 222, keeps: 'xMinYMax' },
        area: { x: TERRACE_WALL, y: -134, width: 196, height: 134 },
    },
    bed: {
        eye: { x: 430, up: 118, away: 1500 },
        view: { x: GARDEN.x + 2, y: -134, width: 236, height: 160, keeps: 'xMidYMax' },
        area: GARDEN,
    },
    balcony: {
        eye: HOUSE_EYE,
        view: { x: 98, y: -228, width: 180, height: 126, keeps: 'xMidYMid' },
        area: { x: 124, y: -170, width: 136, height: 58 },
    },
};
