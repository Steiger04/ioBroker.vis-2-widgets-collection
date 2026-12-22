/**
 * The front door from near: which parts it is put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/frontDoor
 */
import type { DayPhase } from '../../../drawing/dayPhase';
import type { FrontDoorScene } from '../../frontDoorScene';
import { FRONT_DOOR_EYE, NEARER } from '../../frontDoorInSpace';
import { colorsOf } from '../look/colors';
import { glassOf, lightOf, type Light } from '../look/light';
import { nearDoorPart, nearLockGleamPart, nearLockLight, nearStepsPart } from '../parts/nearDoor';
import { nearGroundPart, nearSeasonPart } from '../parts/nearGround';
import { nearLampLight, nearLampPart, nearWallPart, nearWindowLight, nearWindowPart } from '../parts/nearWall';
import type { Scene } from './scene';

/**
 * The light on a wall that fills the picture: the last sun would dye all of it, and by night there is no bright sky
 * beside it.
 */
function onWall({ sun, dome, exposure, ...light }: Light, phase: DayPhase): Light {
    return {
        ...light,
        sun: phase === 'evening' ? { ...sun, color: '#ffcdb4', power: sun.power * 0.72 } : sun,
        dome: phase === 'evening' ? { ...dome, power: dome.power * 1.5 } : dome,
        exposure: phase === 'night' ? exposure * 1.05 : exposure,
    };
}

/**
 * The scene of the front door.
 *
 * @param scene - What is to be seen.
 * @param scene.outside - What it is like outside.
 * @param scene.doorUnlocked - Whether its lock is open.
 * @param scene.light - Whether a light burns in the house.
 * @param scene.lamp - Whether the lamp on the wall burns.
 * @returns The scene.
 */
export function frontDoorScene({ outside, doorUnlocked, light, lamp }: FrontDoorScene): Scene {
    const { season, snow } = outside;
    const { wall, base, door, frame, wreath, berry, groundFar, groundNear } = colorsOf(outside);
    return {
        eye: FRONT_DOOR_EYE,
        light: onWall(lightOf(outside), outside.phase),
        lampScale: NEARER,
        lamps: [
            ...(light ? [nearWindowLight] : []),
            ...(lamp ? nearLampLight(NEARER) : []),
            ...(doorUnlocked ? [nearLockLight(NEARER)] : []),
        ],
        parts: [
            nearWallPart(NEARER, { wall, base }),
            nearGroundPart({ groundFar, groundNear }, season === 'winter', snow),
            nearStepsPart(base, snow),
            nearDoorPart({ door, frame, wreath, berry }, snow),
            nearWindowPart(NEARER, !!light, glassOf(outside), { frame }, snow),
            nearLampPart(!!lamp, snow),
            ...(season ? [nearSeasonPart(season, snow)] : []),
            ...(doorUnlocked ? [nearLockGleamPart()] : []),
        ],
    };
}
