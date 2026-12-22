/**
 * Where the things stand that lie beside the house: the terrace on one side of it, the garden on the other.
 *
 * @module widgets/families/house/shared/rendering/outdoorsInSpace
 * @remarks
 * A place outside takes a piece of ground of the drawing (`OutdoorArea`); everything here is told from the left edge of
 * that, so the same terrace and the same garden stand beside every Bauform. The workshop builds by it, and what moves or
 * glows over the picture is placed by it. Pure.
 */
import type { Rect } from '../drawing/places';
import { seenAt, type Eye } from './pictureSpace';

/** A point of the ground: how far to the right, and its depth. */
export type Foot = readonly [x: number, depth: number];

/** The raised bed: where it begins, how large it is, and the depth of its middle. */
const BED = { from: 81, width: 118, high: 21, deep: 42, depth: -100 } as const;

/** The lights of the path, to both sides of the bed. */
const PATH_LIGHTS = [
    [64, 0],
    [215, 0],
] as const;

/** The gate in the fence at the back. */
const GATE = { x: 16, depth: -120, wide: 36, high: 44 } as const;

/** The lawn of the mower: its station, the middle of its way and how far it goes to each side. */
const LAWN = { station: 18, middle: 130, reach: 56, depth: 52 } as const;

/** How far the spray of the sprinkler reaches to a side, how high it rises and where its head is. */
const SPRAY = { reach: 68, high: 32, head: 30 } as const;

/**
 * Where a thing stands that is to be seen at an x of the picture.
 *
 * @param eye - Where the eye is.
 * @param x - Where it is to be seen.
 * @param depth - The depth it stands in.
 * @returns Its x there.
 */
export const standingAt = (eye: Eye, x: number, depth: number): number =>
    eye.x + ((x - eye.x) * (eye.away - depth)) / eye.away;

/** The water of a sprinkler: where its foot is, the height of its head, and how far and how high its water goes. */
export interface Spray {
    readonly at: Foot;
    readonly head: number;
    readonly reach: number;
    readonly high: number;
    /** How high what it falls on is; the ground where nothing is said. */
    readonly ground?: number;
}

/** Where the things of a garden stand. */
export interface GardenGround {
    /** The bed: the middle of its foot, and its size. */
    readonly bed: { readonly at: Foot; readonly width: number; readonly deep: number; readonly high: number };
    readonly lights: readonly Foot[];
    /** The post the leaf of the gate hangs on, and its size. */
    readonly gate: { readonly at: Foot; readonly wide: number; readonly high: number };
    readonly station: Foot;
    /** The middle of the way of the mower, and how far it goes to each side. */
    readonly lawn: { readonly at: Foot; readonly reach: number };
    readonly sprinkler: Spray;
}

/**
 * Where the things of a garden stand.
 *
 * @param eye - Where the eye is.
 * @param area - The ground it takes in the drawing.
 * @param area.x - Its left edge.
 * @returns Where they stand.
 */
export function gardenGround(eye: Eye, { x: left }: Pick<Rect, 'x'>): GardenGround {
    const at = (x: number, depth: number): Foot => [standingAt(eye, left + x, depth), depth];
    const wider = (eye.away - BED.depth) / eye.away;
    const middle = BED.from + BED.width / 2;
    return {
        bed: { at: at(middle, BED.depth), width: BED.width * wider, deep: BED.deep, high: BED.high },
        lights: PATH_LIGHTS.map(([x, depth]) => at(x, depth)),
        gate: { at: at(GATE.x, GATE.depth), wide: GATE.wide, high: GATE.high },
        station: at(LAWN.station, LAWN.depth),
        lawn: { at: at(LAWN.middle, LAWN.depth), reach: LAWN.reach },
        sprinkler: { at: at(middle, BED.depth + BED.deep / 2 + 8), ...SPRAY },
    };
}

/** Where a mower stands by what it does; one that mows is on its way around the middle of the lawn. */
export function mowerStands({ station, lawn }: GardenGround, look: string): Foot {
    if (look === 'docked') {
        return station;
    }
    const isBetween = look === 'ready' || look === 'returning';
    return isBetween ? [(station[0] + lawn.at[0]) / 2 + 12, lawn.at[1]] : lawn.at;
}

/** How the terrace lies: how deep it is before and behind the corner of the house, and how high its floor is. */
export const TERRACE = { front: 40, back: -140, floor: 7, beam: 120 } as const;

/** The picture of a driving mower: how wide the piece of the plane is that shows it, and how high above and below. */
const DRIVING = { width: 112, above: 38, below: 14 } as const;

/**
 * What of its depth shows a mower that drives.
 *
 * @param x - Where it is.
 * @param size - How large it is built.
 * @returns It, as an upright rectangle there.
 */
export const drivingRect = (x: number, size = 1): Rect => ({
    x: x - (DRIVING.width * size) / 2,
    y: -DRIVING.above * size,
    width: DRIVING.width * size,
    height: (DRIVING.above + DRIVING.below) * size,
});

/** How the page moves the picture of a driving mower. */
export interface DrivingWay {
    /** The mower, facing right, where the plane shows it in the middle of its way. */
    readonly at: Rect;
    /** How far it goes to each side. */
    readonly reach: number;
}

/**
 * Where the plane shows a driving mower.
 *
 * @param eye - Where the eye is.
 * @param ground - The ground of the garden.
 * @param ground.lawn - The way of the mower.
 * @returns It.
 */
export function drivingWay(eye: Eye, { lawn }: GardenGround): DrivingWay {
    const { at, reach } = lawn;
    return { at: seenAt(eye, drivingRect(at[0]), at[1]), reach: (reach * eye.away) / (eye.away - at[1]) };
}

/**
 * The part of the plane that shows it twice: to the left as it drives to the right, to the right as it drives back.
 *
 * @param way - The way of the mower.
 * @param way.at - Where the plane shows it.
 * @returns The part.
 */
export const drivingSheet = ({ at }: DrivingWay): Rect => ({ ...at, x: at.x - at.width / 2, width: 2 * at.width });

/** How far apart the two stand in the scene. */
export const DRIVING_APART = DRIVING.width;

/** Where smoke stands over a place outside. */
export interface SmokeCloud {
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
}

/**
 * Where smoke stands: all over a terrace, over the bed of a garden, and above the railing of a balcony.
 *
 * @param id - The place.
 * @param at - Where the picture shows it.
 * @param at.x - Its left edge.
 * @param at.y - Its upper edge.
 * @param at.width - Its width.
 * @param at.height - Its height.
 * @returns It.
 */
export function smokeIn(id: string, { x, y, width, height }: Rect): SmokeCloud {
    switch (id) {
        case 'garden':
            return { x: x + BED.from + BED.width / 2, y, rx: 100, ry: 66 };
        case 'balcony':
            return { x: x + width / 2, y, rx: width * 0.8, ry: 58 };
        default:
            return { x: x + width / 2, y: y + height / 2, rx: width * 0.85, ry: height * 0.95 };
    }
}
