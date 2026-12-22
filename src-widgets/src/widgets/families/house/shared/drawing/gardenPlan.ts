/**
 * The plan of the widget „Garten“: where everything stands behind the house and on the balcony of a flat, whatever draws
 * it.
 *
 * @module widgets/families/house/shared/drawing/gardenPlan
 * @remarks
 * In units of the drawing, where things are seen: y downwards, the ground from the horizon at about -95 to the lower edge.
 * The drawn picture is made from it, and the gerechnetes one stands its things so that they are seen in the same places
 * (`gardenInSpace`): so the plates and the taps of the garden belong to both. Pure.
 */
import type { Rect } from './places';

/** A point where something is seen to stand. */
export type Spot = readonly [x: number, y: number];

/** The whole picture, and the part of it a narrow one keeps: the beds with the lights before them. */
export const GARDEN_VIEW: Rect = { x: -460, y: -300, width: 880, height: 400 };
export const NARROW_GARDEN_VIEW: Rect = { x: -262, y: -252, width: 650, height: 352 };

/** Below this width of the picture (px) it keeps the beds alone. */
export const NARROW = 480;

/** The floor before the house at its corner. */
export const FLOOR = { x: -340, y: -50 } as const;

/** How high the wall reaches above the floor, up to the eaves. */
export const WALL = 246;

/** The door in the wall to the place before the house. */
export const GARDEN_DOOR: Rect = { x: -452, y: -196, width: 92, height: 138 };

/** The firs behind the garden: where each stands and how high it is. */
export const GARDEN_FIRS = [
    [-262, -96, 150],
    [-196, -96, 190],
    [-118, -98, 140],
    [-40, -99, 170],
    [30, -99, 120],
    [196, -98, 170],
    [262, -97, 205],
    [400, -96, 180],
    [520, -95, 220],
    [600, -95, 160],
    [690, -94, 210],
    [800, -94, 180],
    [-330, -96, 180],
    [920, -94, 220],
    [1040, -94, 190],
] as const;

/** The two trees: the one before the hills and the one at the edge. */
export const GARDEN_TREES = {
    far: { x: 118, y: -94, h: 205 },
    near: { x: 470, y: -58, h: 290 },
} as const;

/** The stepping stones from the terrace into the garden: the middle of each and how far it reaches. */
export const STONES = [
    [-300, -12, 26, 6],
    [-262, 6, 27, 6.5],
    [-282, 28, 30, 7.5],
    [-262, 52, 32, 8.5],
    [-290, 80, 36, 10],
] as const;

/** The shed at the end of the garden: the left end of its foot, its width, its wall and its ridge. */
export const SHED = { at: [258, -72], width: 104, wall: 86, ridge: 120 } as const;

/** How far the terrace reaches from the wall, and how high its pergola is. */
export const GARDEN_TERRACE = { width: 196, height: 134 } as const;

/** A bed: its size, and how far down it stands. */
export const GARDEN_BED = { width: 154, height: 24, y: 42 } as const;

/** How large the mowers and their stations are drawn, and the lights along the path. */
export const MOWER_SIZE = 1.15;
export const PATH_LIGHT_SIZE = 1.15;

/** Where the lights along the path stand. */
export const PATH_FEET = [
    [-214, 74],
    [-28, 74],
    [160, 74],
    [350, 74],
] as const satisfies readonly Spot[];

/** The railing of the balcony: its top, its bottom, and how far its bars are apart. */
export const RAILING = { top: -142, bottom: -64, bar: 22, end: 1600 } as const;

/** The string of lights above the railing, from the wall to a post and on out of the picture. */
export const BALCONY_STRING = { y: -222, swag: 236, sag: 26, bulbs: 8, swags: 8 } as const;

/** Where smoke stands. */
export interface SmokeOutside {
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
}

/** The smoke of each place: all over the terrace, over the beds, above the railing. */
export const GARDEN_SMOKE: Readonly<Record<string, SmokeOutside>> = {
    terrace: {
        x: FLOOR.x + GARDEN_TERRACE.width / 2,
        y: FLOOR.y - GARDEN_TERRACE.height / 2,
        rx: GARDEN_TERRACE.width * 0.85,
        ry: GARDEN_TERRACE.height * 0.95,
    },
    garden: { x: 70, y: 0, rx: 240, ry: 110 },
    balcony: { x: 0, y: -90, rx: 300, ry: 110 },
};
