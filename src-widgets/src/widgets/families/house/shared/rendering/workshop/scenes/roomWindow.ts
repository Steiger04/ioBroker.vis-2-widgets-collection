/**
 * The window of a room from near: which parts it is put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/roomWindow
 */
import type { DayPhase } from '../../../drawing/dayPhase';
import type { Interior } from '../../../drawing/places';
import { ROOM_EYE, ROOM_NEARER } from '../../roomInSpace';
import type { RoomWindowScene } from '../../roomScene';
import type { Tone } from '../kit/heap';
import { lit, toneOf } from '../kit/tones';
import { colorsOf } from '../look/colors';
import { glassOf, lightOf } from '../look/light';
import { flowerBoxPart } from '../parts/flowerBox';
import { nearRoomPart } from '../parts/nearRoom';
import { boardWallPart, curtainPart, nearFramePart, nearSashPart, NEAR_LAMP } from '../parts/nearWindow';
import type { Scene } from './scene';

/** The interiors behind a wall of wood, as in the gable of the drawn house. */
const IN_WOOD: ReadonlySet<Interior> = new Set<Interior>(['study', 'children', 'bath']);

/**
 * What the wall and the white of the frame throw back of the light, by the phase. From near there is nothing beside them
 * to tell the colour of the light from their own: they are painted against it, or the plaster of the evening were orange
 * and the frame drowned in the wall. The drawing keeps both pale as well.
 */
const PAINTED: Readonly<Record<DayPhase, Readonly<Record<'wall' | 'wood' | 'frame', Tone>>>> = {
    day: { wall: [1, 1, 1], wood: [1, 1, 1], frame: [1, 1, 1] },
    evening: { wall: [0.8, 0.96, 1.16], wood: [0.78, 1.06, 1.5], frame: [1, 1.18, 1.42] },
    night: { wall: [1, 1, 1], wood: [1.6, 1.6, 1.75], frame: [2.6, 2, 1.45] },
};

/**
 * The scene of a room behind its window.
 *
 * @param scene - What is to be seen.
 * @param scene.outside - What it is like outside.
 * @param scene.interior - What is seen behind the window.
 * @param scene.light - Whether a lamp burns.
 * @param scene.window - How open it is.
 * @returns The scene.
 */
export function roomWindowScene({ outside, interior, light, window }: RoomWindowScene): Scene {
    const isLit = !!light;
    const openness = window ?? 'closed';
    const { phase, season, snow, christmas } = outside;
    const { wall, wood, frame: white } = colorsOf(outside);
    const painted = PAINTED[phase];
    const frame = lit(toneOf(white), painted.frame);
    const glass = glassOf(outside);
    const sash = { isLit, glass, color: frame };
    return {
        eye: ROOM_EYE,
        light: lightOf(outside),
        lampScale: ROOM_NEARER,
        lamps: isLit ? [NEAR_LAMP] : [],
        parts: [
            IN_WOOD.has(interior) ? boardWallPart(wood, painted.wood) : boardWallPart(wall, painted.wall),
            nearFramePart(snow, frame),
            nearRoomPart(interior, isLit, { glass, christmas }),
            curtainPart(openness === 'open', sash),
            nearSashPart(openness, sash),
            ...(season && season !== 'winter' ? [flowerBoxPart(season)] : []),
        ],
    };
}
