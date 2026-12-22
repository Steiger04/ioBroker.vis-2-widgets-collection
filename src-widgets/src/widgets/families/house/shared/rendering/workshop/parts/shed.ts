/**
 * The shed at the end of the garden, as the drawing has it: boards, a green door, a roof with its gable to the front.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/shed
 * @remarks
 * In measures of the drawing around the left end of its foot, its front at the depth 0.
 */
import { SHED } from '../../../drawing/gardenPlan';
import type { Kit } from '../kit/Kit';
import { around, strip, trimmed, type Opening, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import { partOf } from '../scenes/scene';

const COLORS = { wood: '#a27a58', door: '#5d8069', window: '#3b5446', roof: '#59636f', edge: '#8a6547' } as const;

/** Its door, and how far it goes back. */
const DOOR: Opening = { left: 31, right: 73, bottom: 0, top: 62 };
const DEEP = 92;

const { width, wall, ridge } = SHED;
const MIDDLE = width / 2;
const SLOPE = Math.atan((ridge - wall - 6) / MIDDLE);

const FRONT: Outline = [
    [0, 0],
    [width, 0],
    [width, wall],
    [MIDDLE, ridge - 6],
    [0, wall],
];

/** The shed. */
export const shedPart = partOf('shed', function* putShed(kit: Kit, snow: boolean) {
    const wood = { of: 'wood' } as const;
    kit.wall(FRONT, [], { front: -3, thick: 4 }, times(toneOf(COLORS.wood), 0.5));
    const [wide, joint] = [10.4, 1.1];
    for (let x = 0; x < width; x += wide) {
        for (const piece of around(strip(FRONT, x + joint / 2, x + wide - joint / 2), [trimmed(DOOR)])) {
            kit.put(slab(piece, 3), [0, 0, 0], kit.varied(COLORS.wood, 0.1), wood);
        }
    }
    yield;
    for (const x of [1.5, width - 1.5]) {
        for (let z = 0; z > -DEEP; z -= wide) {
            kit.box([3, wall, wide - joint], [x, wall / 2, z - wide / 2], kit.varied(COLORS.wood, 0.1), {
                ...wood,
                soft: 0.4,
            });
        }
        kit.box([4.4, wall, 4.4], [x, wall / 2, 0], COLORS.edge, { ...wood, soft: 0.6 });
    }
    // The door with its window and its knob.
    const [middle, high] = [(DOOR.left + DOOR.right) / 2, DOOR.top];
    for (let board = 0; board < 4; board++) {
        const each = (DOOR.right - DOOR.left - 2) / 4;
        kit.box(
            [each - 0.6, high - 1, 2.6],
            [DOOR.left + 1 + each * (board + 0.5), high / 2, -1],
            kit.varied(COLORS.door, 0.06),
            { ...wood, soft: 0.4 },
        );
    }
    for (const side of [-1, 1]) {
        kit.box([3, high + 3, 3], [middle + side * 22.4, high / 2 + 1, 1], COLORS.edge, { ...wood, soft: 0.5 });
    }
    kit.box([48, 3, 3], [middle, high + 1.4, 1], COLORS.edge, { ...wood, soft: 0.5 });
    kit.box([29, 17, 1.6], [middle, 48.5, 0.8], COLORS.edge, { ...wood, soft: 0.5 });
    kit.box([25, 13, 1.6], [middle, 48.5, 1.4], '#6f8fa6', { of: 'satin', soft: 0.3 });
    for (const [at, size] of [
        [
            [middle, 48.5, 2.2],
            [1.4, 13, 1],
        ],
        [
            [middle, 48.5, 2.2],
            [25, 1.4, 1],
        ],
    ] as const) {
        kit.box(size, at, COLORS.edge, { ...wood, soft: 0.2 });
    }
    kit.ball(1.9, [DOOR.right - 6, 28, 2.4], '#e9e2d4', { of: 'satin' });
    yield;
    const run = MIDDLE + 13;
    const length = run / Math.cos(SLOPE);
    for (const side of [-1, 1]) {
        const on = (down: number, above: number): readonly [number, number] => [
            MIDDLE + side * (down * Math.cos(SLOPE) + above * Math.sin(SLOPE)),
            ridge - 3 - down * Math.sin(SLOPE) + above * Math.cos(SLOPE),
        ];
        const turn = [0, 0, -side * SLOPE] as const;
        const [x, y] = on(length / 2, 0);
        const centre = (9 - DEEP - 6) / 2;
        kit.box([length, 3.4, DEEP + 14], [x, y, centre], COLORS.edge, { ...wood, soft: 0, turn });
        const rows = 5;
        for (let row = 0; row < rows; row++) {
            const [tx, ty] = on((length * (row + 0.5)) / rows, 2.4);
            for (let column = 0; column < 7; column++) {
                kit.box(
                    [(length / rows) * 1.2, 1.8, (DEEP + 15) / 7 - 0.7],
                    [tx, ty, 9.5 - ((DEEP + 15) / 7) * (column + 0.5)],
                    times(kit.varied(COLORS.roof, 0.1), 1.2),
                    { of: 'tile', soft: 0.7, turn: [0, 0, -side * (SLOPE - 0.05)] },
                );
            }
        }
        const [bx, by] = on(length / 2, 0.6);
        kit.box([length + 2, 6.4, 2.4], [bx, by, 10], times(toneOf(COLORS.roof), 1.05), {
            of: 'satin',
            soft: 0.6,
            turn,
        });
        if (snow) {
            const [sx, sy] = on(length / 2 + 1, 3.6);
            kit.put(blanket([length + 6, DEEP + 20, 9], 3.4, side + 2), [sx, sy, centre], SNOW, { of: 'snow', turn });
        }
        yield;
    }
    if (snow) {
        kit.put(blanket([24, DEEP + 18, 8], 1, 5), [MIDDLE, ridge - 1, (9 - DEEP - 6) / 2], SNOW, { of: 'snow' });
    }
});
