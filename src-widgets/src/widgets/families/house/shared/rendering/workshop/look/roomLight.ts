/**
 * The light in a room behind its window, reckoned corner by corner while the room is built.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/roomLight
 * @remarks
 * A lamp under the ceiling and what the walls throw back. Reckoned instead of lit, a room costs no lamp of the scene, is
 * smooth, and is as bright by night as by day. A dark room has what little falls in through its window.
 */
import type { Shading, Tone } from '../kit/heap';
import type { Three } from '../kit/Kit';
import { lit, mixed, times, toneOf } from '../kit/tones';
import type { Glass } from './light';

/** The light of a lamp: bright where it hangs, amber where little of it comes. */
const LAMP = { near: toneOf('#ffe9bf'), far: toneOf('#ffbe72') } as const;

/** Lights whatever stands in a room, by its own colour. */
export type RoomLight = (color: string | Tone, factor?: number) => Shading;

/**
 * The light of a room.
 *
 * @param isLit - Whether its lamp is on.
 * @param lamp - Where the lamp hangs.
 * @param reach - How far its light carries: about the size of the room.
 * @param outside - What falls in from outside.
 * @param front - The depth the room begins at.
 * @param into - How far into a dark room the light from outside carries.
 * @returns It.
 */
export const roomLight =
    (
        isLit: boolean,
        lamp: Three,
        reach: number,
        outside: Pick<Glass, 'indoors' | 'dim'>,
        front = 0,
        into = 26,
    ): RoomLight =>
    (color, factor = 1) => {
        const tone = typeof color === 'string' ? toneOf(color) : color;
        if (!isLit) {
            const dim = times(lit(tone, toneOf(outside.indoors)), outside.dim);
            return at => times(dim, (0.05 + 0.3 * Math.exp((at.z - front) / into)) * factor);
        }
        return (at, facing) => {
            const way = [lamp[0] - at.x, lamp[1] - at.y, lamp[2] - at.z];
            const far = Math.hypot(...way) || 1;
            const towards = (way[0] * facing.x + way[1] * facing.y + way[2] * facing.z) / far;
            const direct = Math.max(0, towards * 0.75 + 0.25) / (0.35 + (far / reach) ** 2);
            const bright = 0.8 + 1.15 * direct;
            return times(lit(tone, mixed(LAMP.far, LAMP.near, Math.min(1, direct * 1.15))), bright * factor);
        };
    };
