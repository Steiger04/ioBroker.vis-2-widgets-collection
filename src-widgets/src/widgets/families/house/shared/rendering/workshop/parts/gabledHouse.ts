/**
 * The house with the gable to the front: walls, gable, roof and chimney, as the drawing has them (`Building`).
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/gabledHouse
 */
import type { Rect } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { around, openingOf, strip, trimmed, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { times } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import { putChimney } from './chimney';
import { putTiledSlope, TILED } from './tiledSlope';

/** The body: its walls, its eaves and its ridge. */
const BODY = { left: -230, right: 170, middle: -30, eaves: 276, ridge: 412, deep: 350, base: 40, gable: 264 } as const;
/** Between its outer walls. */
export const INSIDE_HOUSE = { left: BODY.left + 14, right: BODY.right - 14 } as const;

const RISE = (BODY.ridge - BODY.eaves) / (BODY.right - BODY.middle);
const SLOPE = Math.atan(RISE);

/** The roof: how far it reaches out over the walls at the sides, and from where to where it lies. */
const ROOF = { beyond: 44, front: 34, back: -18 - BODY.deep } as const;

/** How high the gable is over a point of the front. */
const gableAt = (x: number): number => BODY.ridge - Math.abs(x - BODY.middle) * RISE;

const FRONT: Outline = [
    [BODY.left, 0],
    [BODY.right, 0],
    [BODY.right, BODY.eaves],
    [BODY.middle, BODY.ridge],
    [BODY.left, BODY.eaves],
];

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
        const { middle, right, ridge } = BODY;
        const { front, back } = ROOF;
        const whole = front - back;
        const length = (right - middle + ROOF.beyond) / Math.cos(SLOPE);
        for (const side of [-1, 1] as const) {
            const tiled = { ridge: [middle, ridge + 4], side, slope: SLOPE, length, front, back, rows: 16 } as const;
            yield* putTiledSlope(kit, tiled, snow, colors);
        }
        if (snow) {
            // Over the ridge.
            kit.put(blanket([70, whole + 15, 15], 3, 5), [middle, ridge + 7, (front + back) / 2], SNOW, { of: 'snow' });
        } else {
            for (let tile = 0; tile < 15; tile++) {
                const along = whole / 15;
                kit.rod(
                    [8, 8.6],
                    along - 0.8,
                    [middle, ridge + 13, front - (tile + 0.5) * along],
                    times(kit.varied(colors.roof, 0.1), TILED.light),
                    {
                        of: 'tile',
                        turn: [Math.PI / 2, 0, 0],
                    },
                );
            }
        }
        yield;
        putChimney(kit, { x: 74, z: -120, from: 330, courses: 15 }, snow, colors);
    },
);
