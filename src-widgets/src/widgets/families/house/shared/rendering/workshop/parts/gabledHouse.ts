/**
 * The house with the gable to the front: walls, gable, roof and chimney, as the drawing has them (`Building`).
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/gabledHouse
 */
import type { Rect } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { around, openingOf, strip, type Opening, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';

/** The body: its walls, its eaves and its ridge. */
const BODY = { left: -230, right: 170, middle: -30, eaves: 276, ridge: 412, deep: 350, base: 40, gable: 264 } as const;
/** Between its outer walls. */
const INSIDE = { left: BODY.left + 14, right: BODY.right - 14 } as const;

/** The openings at the height of another, and which of them are to its left and to its right. */
function openingsBeside(own: Rect, others: readonly Rect[]): Readonly<Record<'left' | 'right', readonly Rect[]>> {
    const level = others.filter(({ y, height }) => y < own.y + own.height && y + height > own.y);
    return {
        left: level.filter(({ x, width }) => x + width <= own.x),
        right: level.filter(({ x }) => x >= own.x + own.width),
    };
}

/**
 * How much of the front wall is free beside an opening, up to the next one; a leaf may reach beyond the corner.
 *
 * @param own - The opening.
 * @param others - All of them.
 * @returns How much to each side.
 */
export function freeBeside(own: Rect, others: readonly Rect[]): Readonly<Record<'left' | 'right', number>> {
    const { left, right } = openingsBeside(own, others);
    const most = 1000;
    return {
        left: Math.min(most, ...left.map(({ x, width }) => own.x - x - width)),
        right: Math.min(most, ...right.map(({ x }) => x - own.x - own.width)),
    };
}

/**
 * The walls to both sides of a room: halfway to the next window, or the lamp of one room would be seen in another.
 *
 * @param own - The window of the room.
 * @param others - The windows of all rooms.
 * @returns Where they are.
 */
export function wallsAround(own: Rect, others: readonly Rect[]): Pick<Opening, 'left' | 'right'> {
    const beside = openingsBeside(own, others);
    const right = own.x + own.width;
    return {
        left: Math.max(INSIDE.left, ...beside.left.map(({ x, width }) => (x + width + own.x) / 2)),
        right: Math.min(INSIDE.right, ...beside.right.map(({ x }) => (x + right) / 2)),
    };
}

const RISE = (BODY.ridge - BODY.eaves) / (BODY.right - BODY.middle);
const SLOPE = Math.atan(RISE);

/** The roof: how far it reaches out over the walls, how thick it is, and how much lighter than drawn: it lies in the sun. */
const ROOF = { beyond: 44, front: 34, back: 18, thick: 9, light: 1.35 } as const;

/** How high the gable is over a point of the front. */
const gableAt = (x: number): number => BODY.ridge - Math.abs(x - BODY.middle) * RISE;

const FRONT: Outline = [
    [BODY.left, 0],
    [BODY.right, 0],
    [BODY.right, BODY.eaves],
    [BODY.middle, BODY.ridge],
    [BODY.left, BODY.eaves],
];

/** What a trim around an opening takes of the boards beside it. */
const trimmed = ({ left, right, bottom, top }: Opening): Opening => ({
    left: left - 5,
    right: right + 5,
    bottom: bottom - 10,
    top: top + 5,
});

/** The walls with the openings in them, the base and the boards of the gable. */
export const wallsPart = partOf(
    'walls',
    function* putWalls(kit: Kit, openings: readonly Rect[], colors: Pick<Colors, 'wall' | 'wood' | 'base'>) {
        const holes = openings.map(openingOf);
        const { left, right, middle, eaves, deep, base, gable } = BODY;
        kit.wall(FRONT, holes, { front: 0, thick: 14 }, colors.wall, { of: 'plaster' });
        yield;
        const side = { of: 'plaster', soft: 0 } as const;
        for (const x of [left + 7, right - 7]) {
            kit.box([14, eaves, deep], [x, eaves / 2, -deep / 2], colors.wall, side);
        }
        kit.put(slab(FRONT, 10), [0, 0, 10 - deep], colors.wall, { of: 'plaster' });
        kit.wall(
            [
                [left - 4, 0],
                [right + 4, 0],
                [right + 4, base],
                [left - 4, base],
            ],
            holes,
            { front: 4, thick: 6 },
            colors.base,
            { of: 'plaster' },
        );
        kit.box([6, base, deep], [right + 1, base / 2, -deep / 2], colors.base, side);
        yield;
        // Every board ends at the slope of the roof.
        const triangle: Outline = [
            [left, gable],
            [right, gable],
            [right, gableAt(right)],
            [middle, BODY.ridge],
            [left, gableAt(left)],
        ];
        const frames = holes.map(trimmed);
        const [wide, joint] = [19, 1.6];
        for (let x = left; x < right; x += wide) {
            const color = times(kit.varied(colors.wood, 0.1), 1.2);
            const board = strip(triangle, x + joint / 2, Math.min(right, x + wide - joint / 2));
            for (const piece of around(board, frames)) {
                kit.put(slab(piece, 5), [0, 0, 5], color, { of: 'wood' });
            }
        }
        kit.box([right - left + 6, 9, 13], [middle, gable - 3, 3], colors.wood, { of: 'wood', soft: 1.5 });
    },
);

/** The roof of single tiles, its boards, its gutters and the chimney. */
export const roofPart = partOf(
    'roof',
    function* putRoof(kit: Kit, snow: boolean, colors: Pick<Colors, 'roof' | 'wood' | 'brick' | 'base'>) {
        const { middle, right, deep, ridge } = BODY;
        const run = right - middle + ROOF.beyond;
        const length = run / Math.cos(SLOPE);
        const whole = deep + ROOF.front + ROOF.back;
        const centre = (ROOF.front - ROOF.back - deep) / 2;
        const lift = 4;
        for (const side of [-1, 1]) {
            /** A point on a slope: how far down it, and how far above it. */
            const on = (down: number, above: number): readonly [number, number] => [
                middle + side * (down * Math.cos(SLOPE) + above * Math.sin(SLOPE)),
                ridge + lift - down * Math.sin(SLOPE) + above * Math.cos(SLOPE),
            ];
            const turn = [0, 0, -side * SLOPE] as const;
            const [x, y] = on(length / 2, 0);
            kit.box([length, ROOF.thick, whole - 2], [x, y, centre], colors.wood, { of: 'wood', soft: 0, turn });
            const [rows, columns] = [16, 18];
            const [down, across] = [length / rows, whole / columns];
            for (let row = 0; row < rows; row++) {
                const [tx, ty] = on((row + 0.5) * down, ROOF.thick / 2 + 2.6);
                for (let column = 0; column < columns; column++) {
                    kit.box(
                        [down * 1.22, 3.4, across - 1],
                        [tx, ty, ROOF.front - (column + 0.5) * across],
                        times(kit.varied(colors.roof, 0.13), ROOF.light),
                        { of: 'tile', soft: 1.3, turn: [0, 0, -side * (SLOPE - 0.07)] },
                    );
                }
            }
            yield;
            // The board along the slope, as dark as the roof.
            const [bx, by] = on(length / 2 + 1, 1);
            kit.box([length + 6, 17, 4], [bx, by, ROOF.front + 1], times(toneOf(colors.roof), ROOF.light), {
                of: 'satin',
                soft: 1.2,
                turn,
            });
            const [gx, gy] = on(length + 5, -3);
            kit.rod([5.4, 5.4], whole, [gx, gy, centre], '#8d959e', {
                of: 'metal',
                sides: 14,
                turn: [Math.PI / 2, 0, 0],
            });
            if (snow) {
                const [sx, sy] = on(length / 2 + 4, ROOF.thick / 2 + 3);
                kit.put(blanket([length + 20, whole + 20, 15], 9, side + 2), [sx, sy, centre], SNOW, {
                    of: 'snow',
                    turn,
                });
                yield;
            }
        }
        if (snow) {
            // Over the ridge.
            kit.put(blanket([70, whole + 15, 15], 3, 5), [middle, ridge + 7, centre], SNOW, { of: 'snow' });
        } else {
            for (let tile = 0; tile < 15; tile++) {
                const along = whole / 15;
                kit.rod(
                    [8, 8.6],
                    along - 0.8,
                    [middle, ridge + 13, ROOF.front - (tile + 0.5) * along],
                    times(kit.varied(colors.roof, 0.1), ROOF.light),
                    {
                        of: 'tile',
                        turn: [Math.PI / 2, 0, 0],
                    },
                );
            }
        }
        yield;
        const chimney = { x: 74, z: -120, from: 330, courses: 15, high: 7.4 } as const;
        for (let course = 0; course < chimney.courses; course++) {
            for (const [half, z] of [-1, 1].flatMap(one => [
                [one, -8.5],
                [one, 8.5],
            ])) {
                const shift = course % 2 ? 2 : -2;
                kit.box(
                    [17 + shift * half * -1, 6.5, 16.4],
                    [chimney.x + half * 8.5 + shift / 2, chimney.from + course * chimney.high, chimney.z + z],
                    kit.varied(colors.brick, 0.14),
                    { soft: 0.8 },
                );
            }
        }
        const top = chimney.from + chimney.courses * chimney.high;
        kit.box(
            [32, chimney.courses * chimney.high, 30],
            [chimney.x, (chimney.from + top) / 2 - 4, chimney.z],
            '#c9b8a6',
            {
                soft: 0,
            },
        );
        kit.box([42, 5, 42], [chimney.x, top - 1, chimney.z], colors.base, { soft: 1.4 });
        kit.rod([6.5, 8], 13, [chimney.x, top + 7, chimney.z], '#b0603f', { sides: 16 });
        if (snow) {
            kit.put(blanket([44, 44, 10], 3, 4), [chimney.x, top + 1.2, chimney.z], SNOW, { of: 'snow' });
        }
    },
);
