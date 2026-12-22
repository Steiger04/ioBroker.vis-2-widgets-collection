/**
 * The bungalow: long low walls, a part of them of wood, under a hipped roof that lies far over them, as the drawing has
 * them (`Building`).
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/bungalow
 */
import type { Rect } from '../../../drawing/places';
import type { Kit, Three } from '../kit/Kit';
import { around, openingOf, outlineOf, trimmed } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { net, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import { putRod } from '../kit/ways';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import { putChimney } from './chimney';

/** The body: its walls, how far to the right those of wood reach, and how high its base is. */
const BODY = { left: -306, right: 192, wood: -184, high: 142, deep: 250, base: 14 } as const;

/** Between its outer walls. */
export const INSIDE_BUNGALOW = { left: BODY.left + 14, right: BODY.right - 14 } as const;

/** The wall a terrace leans on. */
export const BUNGALOW_WALL = BODY.left;

/** The roof: its eaves all around, and its ridge between two hips. */
const ROOF = {
    left: -334,
    right: 218,
    front: 36,
    back: -286,
    eaves: 138,
    ridge: { from: -260, to: 144, z: -125, high: 199 },
    thick: 8,
    light: 1.35,
} as const;

/** The walls with their openings, the boards and the base. */
export const bungalowWallsPart = partOf(
    'walls',
    function* putWalls(kit: Kit, openings: readonly Rect[], colors: Pick<Colors, 'wall' | 'wood' | 'base'>) {
        const holes = openings.map(openingOf);
        const { left, right, wood, high, deep, base } = BODY;
        const plaster = { of: 'plaster', soft: 0 } as const;
        kit.wall(outlineOf({ left, right, bottom: 0, top: high }), holes, { front: 0, thick: 14 }, colors.wall, {
            of: 'plaster',
        });
        yield;
        for (const x of [left + 7, right - 7]) {
            kit.box([14, high, deep], [x, high / 2, -deep / 2], x < 0 ? colors.wood : colors.wall, plaster);
        }
        kit.box([right - left, high, 10], [(left + right) / 2, high / 2, 5 - deep], colors.wall, plaster);
        const foot = outlineOf({ left: left - 4, right: right + 4, bottom: 0, top: base });
        kit.wall(foot, holes, { front: 4, thick: 6 }, colors.base, { of: 'plaster' });
        kit.box([6, base, deep], [right + 1, base / 2, -deep / 2], colors.base, plaster);
        yield;
        const frames = holes.map(trimmed);
        const [count, joint] = [7, 1.6];
        const wide = (wood - left) / count;
        for (let index = 0; index < count; index++) {
            const from = left + index * wide;
            const board = outlineOf({
                left: from + joint / 2,
                right: from + wide - joint / 2,
                bottom: base - 1,
                top: high - 4,
            });
            const color = times(kit.varied(colors.wood, 0.1), 1.2);
            for (const piece of around(board, frames)) {
                kit.put(slab(piece, 5), [0, 0, 5], color, { of: 'wood' });
            }
        }
        // Where the boards end at the plaster.
        kit.box([6, high - base, 8], [wood, (high + base) / 2, 2], colors.wood, { of: 'wood', soft: 1 });
    },
);

/** How high the roof is over a point of the ground: the lowest of its four slopes. */
function roofAt(x: number, z: number): number {
    const { left, right, front, back, eaves, ridge } = ROOF;
    const share = Math.min(
        (front - z) / (front - ridge.z),
        (z - back) / (ridge.z - back),
        (x - left) / (ridge.from - left),
        (right - x) / (right - ridge.to),
        1,
    );
    return eaves + Math.max(0, share) * (ridge.high - eaves);
}

/** Snow all over the roof in one blanket, thick and round at its edge, which it hangs over here and there. */
function putSnowOnRoof(kit: Kit): void {
    const { left, right, front, back } = ROOF;
    const [beyond, thick, round, step] = [9, 15, 18, 10];
    const lines = (from: number, to: number): number[] => {
        const edge = [0, 0.05, 0.2, 0.45, 0.75].map(share => share * round);
        const inner = Math.round((to - from - 2 * round) / step);
        return [
            ...edge.map(by => from + by),
            ...Array.from(
                { length: inner + 1 },
                (_, index) => from + round + ((to - from - 2 * round) * index) / inner,
            ),
            ...edge.reverse().map(by => to - by),
        ];
    };
    const [west, east, north, south] = [left - beyond, right + beyond, back - beyond, front + beyond];
    kit.put(
        net(lines(west, east), lines(north, south), (x, z) => {
            const out = Math.min(
                1,
                Math.hypot(
                    Math.max(0, 1 - Math.min(x - west, east - x) / round),
                    Math.max(0, 1 - Math.min(z - north, south - z) / round),
                ),
            );
            const swell = Math.sin(x * 0.047 + 1) * Math.sin(z * 0.039 + 2.3) + 0.5 * Math.sin(x * 0.11 + z * 0.09);
            const over = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.05 + 2 * Math.sin(x * 0.021));
            const high = thick * Math.sqrt(1 - out * out) * (1 + 0.14 * swell);
            return [x, roofAt(x, z) + ROOF.thick + high - (out > 0.98 ? 3 + 9 * over : 0), z];
        }),
        [0, 0, 0],
        SNOW,
        { of: 'snow' },
    );
}

/** The roof of single tiles, its eaves, its gutters and the chimney. */
export const hippedRoofPart = partOf(
    'roof',
    function* putRoof(kit: Kit, snow: boolean, colors: Pick<Colors, 'roof' | 'frame' | 'brick' | 'base'>) {
        const { left, right, front, back, eaves, ridge, thick, light } = ROOF;
        const [middle, centre] = [(left + right) / 2, (front + back) / 2];
        const lift = eaves + thick;
        // The board under the eaves, and the body of the roof below its tiles.
        kit.box([right - left - 4, 4, front - back - 4], [middle, eaves - 1, centre], colors.frame, {
            of: 'satin',
            soft: 0.8,
        });
        kit.box(
            [right - left, thick, front - back],
            [middle, eaves + thick / 2, centre],
            times(toneOf(colors.roof), light),
            {
                of: 'satin',
                soft: 1.4,
            },
        );
        const corners: readonly Three[] = [
            [left, lift, front],
            [right, lift, front],
            [right, lift, back],
            [left, lift, back],
        ];
        const [west, east]: readonly Three[] = [
            [ridge.from, ridge.high + thick, ridge.z],
            [ridge.to, ridge.high + thick, ridge.z],
        ];
        const [a, b, c, d] = corners;
        for (const face of [
            [a, b, east],
            [a, east, west],
            [b, c, east],
            [c, d, west],
            [c, west, east],
            [d, a, west],
        ] as const) {
            kit.panel(face, colors.roof, 'satin');
        }
        yield;
        if (snow) {
            putSnowOnRoof(kit);
        } else {
            const rise = ridge.high - eaves;
            /** The tiles of a slope, laid as if it faced the eye: from corner to corner below, and above. */
            const tiled = (
                [from, to]: readonly [number, number],
                [fromAbove, toAbove]: readonly [number, number],
                run: number,
                rows: number,
            ): void => {
                const slope = Math.atan(rise / run);
                const down = Math.hypot(rise, run) / rows;
                const wide = 21;
                for (let row = 0; row < rows; row++) {
                    const share = (row + 0.5) / rows;
                    const [first, last] = [from + (fromAbove - from) * share, to + (toAbove - to) * share];
                    const shift = row % 2 ? wide / 2 : 0;
                    for (let at = Math.floor(first / wide) * wide - shift; at < last; at += wide) {
                        const [start, end] = [Math.max(first, at), Math.min(last, at + wide)];
                        if (end - start > 2) {
                            kit.box(
                                [1, 3.4, down * 1.22],
                                [(start + end) / 2, rise * share + 2.4, -run * share],
                                times(kit.varied(colors.roof, 0.13), light),
                                {
                                    of: 'tile',
                                    soft: 0,
                                    turn: [slope - 0.07, 0, 0],
                                    stretch: [end - start - 1, 1, 1],
                                },
                            );
                        }
                    }
                }
            };
            kit.moved([0, lift, front], [0, 0, 0], () =>
                tiled([left, right], [ridge.from, ridge.to], front - ridge.z, 13),
            );
            yield;
            // The hip at the right side, which the eye sees past its edge.
            kit.moved([right, lift, 0], [0, Math.PI / 2, 0], () =>
                tiled([-front, -back], [-ridge.z, -ridge.z], right - ridge.to, 7),
            );
            const cap = times(toneOf(colors.roof), light * 1.05);
            for (const [from, to] of [
                [a, west],
                [b, east],
                [c, east],
                [west, east],
            ]) {
                putRod(kit, [from[0], from[1] + 3, from[2]], [to[0], to[1] + 3, to[2]], 6, cap, { of: 'tile' });
            }
        }
        const metal = { of: 'metal', sides: 14 } as const;
        const gutter = eaves + 3;
        putRod(kit, [left - 2, gutter, front + 4], [right + 2, gutter, front + 4], 4.6, '#8d959e', metal);
        putRod(kit, [right + 4, gutter, front + 2], [right + 4, gutter, back], 4.6, '#8d959e', metal);
        yield;
        putChimney(kit, { x: 41, z: ridge.z, from: 176, courses: 7 }, snow, colors);
    },
);
