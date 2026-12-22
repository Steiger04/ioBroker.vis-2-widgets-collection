/**
 * The room behind its window from near: what `interior` has in the house, with what is seen of it when one stands before
 * the window.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/nearRoom
 * @remarks
 * Measures are units of the drawing, the sill at the height 0. The light is reckoned corner by corner (`roomLight`), and so
 * is the shade where things stand on the floor and before a wall: without it they would float.
 */
import type { Interior } from '../../../drawing/places';
import type { Tone } from '../kit/heap';
import type { Kit, Paint, Put, Three } from '../kit/Kit';
import type { Opening } from '../kit/outlines';
import { shape } from '../kit/shapes';
import { times } from '../kit/tones';
import { putLine } from '../kit/ways';
import type { Glass } from '../look/light';
import { roomLight, type RoomLight } from '../look/roomLight';
import { partOf } from '../scenes/scene';
import { NEAR_ROOM_FRONT, NEAR_WINDOW, putNear } from './nearWindow';

/** The room: as far to the sides as the eye looks into it, and back. */
const ROOM: Opening = { left: -44, right: 106, bottom: -15, top: 74 };
const DEEP = 92;
const FRONT = NEAR_ROOM_FRONT;
/** Its back wall. */
const BACK = FRONT - DEEP;

/** The colours of the walls and the floors, as in the house. */
const LOOKS: Readonly<Record<Interior, { readonly wall: string; readonly floor: string; readonly tiles?: true }>> = {
    study: { wall: '#e8cfa0', floor: '#9a6236' },
    bath: { wall: '#dcead9', floor: '#a9b9b4', tiles: true },
    bedroom: { wall: '#eecdb0', floor: '#a87448' },
    children: { wall: '#f3dc9c', floor: '#b17c4a' },
    kitchen: { wall: '#f6dfae', floor: '#b98a5c' },
    hall: { wall: '#ecd0a4', floor: '#8f6038' },
    living: { wall: '#ecca98', floor: '#8a5a34' },
    laundry: { wall: '#f2dca4', floor: '#9aa3a4', tiles: true },
};

/** Something large that keeps the light from what is beside it: its middle and its size. */
type Bulk = readonly [at: Three, size: Three];

/** How far the shade beside a thing reaches, and how deep it is where they meet. */
const SHADE = { reach: 7.5, deep: 0.62 } as const;

/** How much light is left beside the things of a room. */
function leftBeside(bulks: readonly Bulk[], x: number, y: number, z: number): number {
    let left = 1;
    for (const [[bx, by, bz], [width, height, deep]] of bulks) {
        const away = Math.hypot(
            Math.max(0, Math.abs(x - bx) - width / 2),
            Math.max(0, Math.abs(y - by) - height / 2),
            Math.max(0, Math.abs(z - bz) - deep / 2),
        );
        left *= 1 - SHADE.deep * Math.exp(-away / SHADE.reach);
    }
    return left;
}

/** Furnishes a room: what is put here stands in its light. */
class Furnisher {
    readonly #bulks: Bulk[] = [];

    constructor(
        readonly kit: Kit,
        readonly light: RoomLight,
        readonly isLit: boolean,
    ) {}

    /** A box; one that is large keeps the light from the wall and the floor beside it. */
    box(
        size: Three,
        at: Three,
        color: string | Tone,
        { factor = 1, soft = 0.9, ...how }: Put & { factor?: number } = {},
    ): void {
        this.kit.box(size, at, this.light(color, factor), { of: 'shining', soft, ...how });
        if (Math.max(...size) > 9) {
            this.#bulks.push([at, size]);
        }
    }

    /** A rod, narrower or wider at its top. */
    rod(
        radii: readonly [number, number],
        high: number,
        at: Three,
        color: string,
        how: Put & { factor?: number } = {},
    ): void {
        this.kit.rod(radii, high, at, this.light(color, how.factor), { of: 'shining', sides: 22, ...how });
    }

    /** A ball, or what is made of a stretched one. */
    ball(size: number | Three, at: Three, color: string, how: Put & { factor?: number } = {}): void {
        const stretch: Three = typeof size === 'number' ? [size, size, size] : size;
        this.kit.ball(1, at, this.light(color, how.factor), { of: 'shining', sides: 20, ...how, stretch });
    }

    /** A line, such as a wire or a rail. */
    line(points: readonly Three[], thick: number, color: string): void {
        putLine(this.kit, points, thick, this.light(color), { of: 'shining', sides: 8 });
    }

    /** What burns while the light is on, and is dull glass while it is not. */
    burning(tone: Tone, factor = 1): Paint {
        return this.isLit ? times(tone, factor) : this.light('#aeb4b8');
    }

    /** A lamp that hangs from the ceiling. */
    pendant(x: number, y: number, z: number, color = '#b5542f', size = 1): void {
        this.kit.box(
            [0.5, ROOM.top - y - 4 * size, 0.5],
            [x, (ROOM.top + y + 4 * size) / 2, z],
            this.light('#4a3426', 0.6),
            {
                of: 'shining',
                soft: 0,
            },
        );
        this.rod([1.5 * size, 1.9 * size], 2.4 * size, [x, y + 6.4 * size, z], '#4a3426');
        this.rod([2 * size, 8.4 * size], 5.6 * size, [x, y + 2.8 * size, z], color, { sides: 34, factor: 1.05 });
        this.kit.ball(3.1 * size, [x, y - 0.3 * size, z], this.burning([3.6, 2.9, 1.8]), { of: 'shining', sides: 20 });
    }

    /** Walls, floor and ceiling, with the shade of all that stands there. */
    shell({ wall, floor, tiles }: (typeof LOOKS)[Interior]): void {
        const { left, right, bottom, top } = ROOM;
        const [width, height] = [right - left, top - bottom];
        const [x, y, z] = [(left + right) / 2, (bottom + top) / 2, (FRONT + BACK) / 2];
        const shaded = (color: string, factor = 1): Paint => {
            const plain = this.light(color, factor);
            return (at, facing) => {
                // The corners of the room are darker by themselves.
                const corner = Math.min(at.x - left, right - at.x, at.y - bottom, top - at.y, at.z - BACK + 4);
                const beside = leftBeside(this.#bulks, at.x, at.y, at.z);
                return times(plain(at, facing), beside * (0.82 + 0.18 * Math.min(1, Math.max(0, corner) / 16)));
            };
        };
        const half = Math.PI / 2;
        const of = 'shining';
        this.kit.put(shape('sheet', width, height, 50, 30), [x, y, BACK], shaded(wall), { of });
        const side = shape('sheet', DEEP, height, 24, 22);
        this.kit.put(side, [left, y, z], shaded(wall, 0.9), { of, turn: [0, half, 0] });
        this.kit.put(side, [right, y, z], shaded(wall, 0.9), { of, turn: [0, -half, 0] });
        this.kit.put(shape('sheet', width, DEEP, 12, 8), [x, top, z], shaded('#f3e8d6', 0.8), {
            of,
            turn: [half, 0, 0],
        });
        // Boards from the window to the back wall, or tiles.
        const [boards, long] = tiles ? [12, 7] : [17, 1];
        const wide = width / boards;
        const deep = DEEP / long;
        for (let board = 0; board < boards; board++) {
            for (let row = 0; row < long; row++) {
                const tone = this.kit.varied(floor, tiles ? 0.03 : 0.09);
                const plain = this.light(tone);
                const at: Three = [left + (board + 0.5) * wide, bottom, FRONT - (row + 0.5) * deep];
                this.kit.put(
                    shape('sheet', wide - 0.35, deep - 0.35, 3, tiles ? 3 : 24),
                    at,
                    (corner, facing) =>
                        times(plain(corner, facing), leftBeside(this.#bulks, corner.x, corner.y, corner.z)),
                    { of, turn: [-half, 0, 0] },
                );
            }
        }
        this.kit.put(shape('sheet', width, DEEP, 4, 4), [x, bottom - 0.3, z], this.light(floor, 0.45), {
            of,
            turn: [-half, 0, 0],
        });
        this.kit.box([width, 4, 0.8], [x, bottom + 2, BACK + 0.4], this.light('#f7efe0', 0.95), { of, soft: 0.2 });
    }

    /** A picture on the back wall. */
    picture([x, y]: readonly [number, number], [width, height]: readonly [number, number]): void {
        this.box([width, height, 1.4], [x, y, BACK + 0.8], '#6d4526', { soft: 0.4 });
        this.kit.box([width - 3, height - 3, 0.4], [x, y, BACK + 1.7], this.light('#f3ead6'), {
            of: 'shining',
            soft: 0,
        });
        // Hills under an evening sky.
        this.kit.box([width - 6, height - 6, 0.3], [x, y, BACK + 2], this.light('#d98a3c'), { of: 'shining', soft: 0 });
        this.kit.box(
            [width - 6, (height - 6) * 0.42, 0.3],
            [x, y - (height - 6) * 0.29, BACK + 2.2],
            this.light('#5d7f72'),
            {
                of: 'shining',
                soft: 0,
            },
        );
        this.kit.ball(1, [x + width * 0.14, y + height * 0.12, BACK + 2.2], this.light('#fbe7b4'), {
            of: 'shining',
            stretch: [2.6, 2.6, 0.2],
        });
    }
}

const FLOOR = ROOM.bottom;

/** The plant of the living room: long leaves that bend out of a pot. */
function plant(room: Furnisher, x: number, z: number): void {
    room.rod([7.6, 5.4], 13, [x, FLOOR + 6.5, z], '#e6dccb', { sides: 30 });
    room.rod([8.1, 8.1], 1.8, [x, FLOOR + 13, z], '#f1e8d8', { sides: 30 });
    room.rod([7, 7], 0.6, [x, FLOOR + 13.8, z], '#4a3527', { sides: 24 });
    for (let leaf = 0; leaf < 15; leaf++) {
        const way = leaf * 2.4 + 0.5;
        const long = 25 + ((leaf * 7) % 5) * 5;
        const lean = 0.25 + ((leaf * 3) % 7) * 0.11;
        const from: Three = [x, FLOOR + 14, z];
        const green = ['#4f7d3c', '#5e9147', '#3f6b33'][leaf % 3];
        const at = (share: number): Three => [
            from[0] + Math.cos(way) * Math.sin(lean * (0.5 + share)) * long * share,
            from[1] + Math.cos(lean * (0.4 + share)) * long * share,
            from[2] + Math.sin(way) * Math.sin(lean * (0.5 + share)) * long * share * 0.7,
        ];
        room.line([at(0), at(0.4), at(0.7)], 0.45, '#5b7a3c');
        const [cx, cy, cz] = at(0.88);
        room.ball([4.4, 9.4, 0.8], [cx, cy, cz], green, {
            turn: [0.35 * Math.sin(way), 0, -Math.cos(way) * (lean + 0.25)],
            factor: 0.95 + (leaf % 3) * 0.12,
        });
    }
}

/** The Christmas tree; its lights are on with those of the room. */
function christmasTree(room: Furnisher, x: number, z: number): void {
    const { kit, isLit } = room;
    const high = 66;
    room.rod([2.2, 2.6], 9, [x, FLOOR + 4, z], '#6a4428');
    const tiers = 9;
    for (let tier = 0; tier < tiers; tier++) {
        const share = tier / tiers;
        const wide = 22 * (1 - share * 0.86);
        // Every tier is a ring of boughs that hang a little.
        const boughs = 15;
        for (let bough = 0; bough < boughs; bough++) {
            const way = (bough / boughs) * Math.PI * 2 + tier * 0.7;
            const color = ['#3f7a45', '#356b3d', '#4b8a4e'][(bough + tier) % 3];
            room.ball(
                [wide * 0.62, 2.7, wide * 0.24 + 1.1],
                [x + Math.cos(way) * wide * 0.5, FLOOR + 10 + high * share * 0.9, z + Math.sin(way) * wide * 0.5],
                color,
                { turn: [0, -way, -0.42], sides: 10, factor: 0.9 + 0.25 * kit.random() },
            );
        }
    }
    for (let one = 0; one < 44; one++) {
        const share = one / 44;
        const way = one * 2.4;
        const out = 23 * (1 - share * 0.88);
        const at: Three = [
            x + Math.sin(way) * out,
            FLOOR + 9 + high * share * 0.9,
            z + Math.abs(Math.cos(way)) * out + 1.5,
        ];
        if (one % 3) {
            kit.ball(0.95, at, isLit ? [3.6, 2.8, 1.4] : room.light('#c9b88a'), { of: 'shining', sides: 8 });
        } else {
            room.ball(2.1, at, one % 2 ? '#d5483a' : '#e2b04a', { factor: 1.2 });
        }
    }
    kit.ball(2.8, [x, FLOOR + 13 + high * 0.92, z], isLit ? [3.2, 2.6, 1.4] : room.light('#e2b04a'), { of: 'shining' });
    for (const [dx, color, size] of [
        [-15, '#b8432f', 9],
        [-6, '#3f7f8c', 6.5],
        [14, '#e0b04a', 7.5],
    ] as const) {
        room.box([size, size * 0.8, size], [x + dx, FLOOR + size * 0.4, z + 17], color);
        room.box([1.2, size * 0.84, size + 0.3], [x + dx, FLOOR + size * 0.42, z + 17], '#f6eddc', { soft: 0.1 });
    }
}

/** A chair with a back of cloth, seen from the window. */
function chair(room: Furnisher, x: number, z: number, color: string): void {
    room.box([15, 2.6, 13], [x, FLOOR + 17, z], color, { soft: 1.2 });
    room.box([14.5, 19, 2.4], [x, FLOOR + 30, z + 6], color, { soft: 1.6 });
    for (const [dx, dz] of [
        [-6, -5],
        [6, -5],
        [-6, 5],
        [6, 5],
    ]) {
        room.rod([0.7, 0.5], 16, [x + dx, FLOOR + 8, z + dz], '#6b4429');
    }
}

const FURNISH: Readonly<Record<Interior, (room: Furnisher, christmas: boolean) => void>> = {
    living: (room, christmas) => {
        const [x, z] = [8, -76];
        const cloth = '#a5492f';
        room.box([66, 11, 27], [x, FLOOR + 9, z], cloth, { soft: 2.4 });
        for (const side of [-1, 1]) {
            room.box([29, 6, 24], [x + side * 14.6, FLOOR + 17, z + 2], '#b4543a', { soft: 2.4 });
            room.box([29, 17, 8], [x + side * 14.6, FLOOR + 26, z - 9.5], '#b4543a', { soft: 3 });
            room.box([8, 19, 27], [x + side * 34, FLOOR + 13, z], '#98432b', { soft: 2.8 });
            room.rod([1, 0.7], 4, [x + side * 30, FLOOR + 2, z + 11], '#4b2f1c');
        }
        room.box([13, 12, 4.4], [x - 21, FLOOR + 25, z - 1], '#e3b04e', { soft: 2, turn: [-0.25, 0.2, 0.1] });
        room.box([12, 11, 4.4], [x + 19, FLOOR + 25, z - 1], '#e9dcc4', { soft: 2, turn: [-0.25, -0.2, -0.12] });
        // A low table on a rug.
        room.kit.put(shape('sheet', 74, 34, 24, 12), [x + 6, FLOOR + 0.5, -40], room.light('#d9c3a0'), {
            of: 'shining',
            turn: [-Math.PI / 2, 0, 0],
        });
        room.rod([13, 13], 1.6, [x + 14, FLOOR + 12, -44], '#8a5a34', { sides: 40 });
        for (const way of [0.5, 2.6, 4.7]) {
            room.rod([0.8, 0.6], 11, [x + 14 + Math.cos(way) * 8, FLOOR + 6, -44 + Math.sin(way) * 8], '#6b4429');
        }
        room.box([8, 1.4, 6], [x + 11, FLOOR + 13.6, -43], '#3f7f8c', { soft: 0.3 });
        room.picture([-2, 47], [31, 21]);
        if (christmas) {
            christmasTree(room, 53, -62);
        } else {
            plant(room, 57, -74);
        }
        room.pendant(26, 51, -50, '#c8642f', 1.1);
    },
    kitchen: room => {
        const { kit, light } = room;
        const front = BACK + 24;
        // The cupboards below with their doors, the worktop, tiles on the wall.
        room.box([150, 33, 22], [31, FLOOR + 18, BACK + 11], '#c48d58', { soft: 0.4 });
        for (let door = 0; door < 6; door++) {
            const x = -32 + door * 24;
            room.box([22, 28, 1.2], [x, FLOOR + 18, front - 1.4], '#d09a64', { soft: 0.5 });
            kit.box([17, 22, 0.5], [x, FLOOR + 18, front - 0.6], light('#c48d58', 0.95), { of: 'shining', soft: 0.3 });
            room.rod([0.5, 0.5], 6, [x + (door % 2 ? -8 : 8), FLOOR + 27, front + 0.6], '#d8d2c6', { factor: 1.1 });
        }
        room.box([152, 2.6, 25], [31, FLOOR + 36, BACK + 12], '#f0e0c6', { soft: 0.6 });
        const top = FLOOR + 37.3;
        for (let tile = 0; tile < 48; tile++) {
            const [column, row] = [tile % 16, Math.floor(tile / 16)];
            kit.box(
                [8.6, 5.2, 0.5],
                [-36 + column * 9.1 + (row % 2) * 4.5, top + 3 + row * 5.7, BACK + 0.4],
                light(kit.varied('#f6eedd', 0.04)),
                { of: 'shining', soft: 0.2 },
            );
        }
        // Boards on the wall with crockery on them.
        room.box([44, 1.6, 10], [-4, 47, BACK + 5], '#a86f3f', { soft: 0.3 });
        for (const [x, color] of [
            [-20, '#f2ece0'],
            [-13, '#e0b27a'],
            [-6, '#f2ece0'],
            [2, '#7f9c8c'],
            [9, '#f2ece0'],
        ] as const) {
            room.rod([2.8, 2.3], 5, [x, 50.4, BACK + 5], color);
        }
        // A pot on the stove, a kettle, bottles, a bowl of lemons.
        room.box([30, 0.6, 17], [4, top + 0.2, BACK + 12], '#2e3136', { soft: 0.2 });
        room.rod([7, 7], 9, [2, top + 5, BACK + 12], '#a13b2c', { sides: 32 });
        room.rod([7.4, 7.4], 1.2, [2, top + 9.8, BACK + 12], '#8d3426', { sides: 32 });
        room.ball(1.1, [2, top + 11.2, BACK + 12], '#2e3136');
        for (const side of [-1, 1]) {
            room.box([3, 1, 1.4], [2 + side * 8.2, top + 7.4, BACK + 12], '#2e3136', { soft: 0.3 });
        }
        room.ball([6.4, 5.8, 6.4], [39, top + 5.4, BACK + 13], '#6d8896', { factor: 1.1 });
        room.line(
            [
                [33.6, top + 9, BACK + 13],
                [35, top + 14, BACK + 13],
                [43, top + 14, BACK + 13],
                [44.4, top + 9, BACK + 13],
            ],
            0.7,
            '#2e3136',
        );
        room.rod([1.2, 2.6], 17, [63, top + 8, BACK + 10], '#4d6b3a');
        room.rod([1.1, 2.3], 14, [70, top + 7, BACK + 13], '#c98a34');
        room.rod([1.4, 2.2], 11, [76, top + 5.5, BACK + 9], '#7d3f2a');
        room.pendant(16, 45, -56, '#b5542f', 0.95);
        room.pendant(60, 45, -56, '#b5542f', 0.95);
    },
    hall: room => {
        const { kit } = room;
        // A rail with coats, a hat above, a bench with shoes below it.
        room.box([66, 6, 2], [16, 46, BACK + 1.2], '#7a4f2c', { soft: 0.5 });
        room.box([68, 1.8, 11], [16, 52, BACK + 5.6], '#8a5c36', { soft: 0.4 });
        for (let hook = 0; hook < 6; hook++) {
            room.rod([0.7, 0.7], 5, [-10 + hook * 12, 44, BACK + 4], '#3d2a1c', { turn: [Math.PI / 2.4, 0, 0] });
        }
        for (const [x, wide, long, color] of [
            [-9, 13, 38, '#4f6f86'],
            [5, 12, 32, '#b0533a'],
            [40, 14, 42, '#8b7a4a'],
        ] as const) {
            room.rod([wide * 0.27, wide * 0.56], long, [x, 43 - long / 2, BACK + 7], color, {
                sides: 26,
                stretch: [1, 1, 0.55],
            });
            room.ball([wide * 0.42, 3.4, 3.4], [x, 42, BACK + 7], color);
            for (const side of [-1, 1]) {
                room.rod([1.9, 1.7], long * 0.62, [x + side * wide * 0.46, 40 - long * 0.31, BACK + 8.4], color, {
                    turn: [0, 0, side * 0.13],
                    factor: 0.93,
                });
            }
        }
        room.rod([4.4, 4.8], 4.6, [2, 55.4, BACK + 6], '#5b4632', { sides: 28 });
        room.rod([8, 8], 0.8, [2, 53.4, BACK + 6], '#5b4632', { sides: 34 });
        room.box([13, 7, 8], [40, 56.6, BACK + 6], '#c99a5c', { soft: 0.8 });
        room.box([62, 2.6, 13], [16, FLOOR + 14, BACK + 8], '#8a5c36', { soft: 0.6 });
        for (const x of [-12, 44]) {
            room.box([2.4, 13, 11], [x, FLOOR + 6.5, BACK + 8], '#7a4f2c', { soft: 0.4 });
        }
        for (const [x, color] of [
            [0, '#b8432f'],
            [6, '#b8432f'],
            [22, '#38506b'],
            [28, '#38506b'],
        ] as const) {
            room.ball([2.6, 2.4, 5.4], [x, FLOOR + 2, BACK + 10], color);
        }
        // A mirror beside it.
        room.box([20, 40, 1.4], [64, 32, BACK + 0.8], '#7a4f2c', { soft: 0.5 });
        kit.box([16.4, 36.4, 0.6], [64, 32, BACK + 1.7], room.light('#cfe0e4', 1.15), { of: 'shining', soft: 0 });
        kit.ball(3.6, [46, 62, -56], room.burning([3.6, 2.9, 1.8]), { of: 'shining', sides: 22 });
        room.rod([2.6, 3.4], 2.2, [46, 66, -56], '#4a3426');
    },
    bath: room => {
        const { kit, light } = room;
        for (let tile = 0; tile < 17 * 6; tile++) {
            const [column, row] = [tile % 17, Math.floor(tile / 17)];
            kit.box(
                [8.3, 8.3, 0.5],
                [-38 + column * 8.8, FLOOR + 5 + row * 8.8, BACK + 0.4],
                light(kit.varied('#eef3ee', 0.035)),
                { of: 'shining', soft: 0.2 },
            );
        }
        // The basin on its board, the tap, the mirror above.
        room.box([62, 2.6, 21], [11, 9, BACK + 11], '#a8713f', { soft: 0.5 });
        room.rod([11, 7], 7, [8, 13.6, BACK + 12], '#ffffff', { sides: 40, factor: 1.05 });
        room.rod([9.6, 9.6], 0.4, [8, 17.2, BACK + 12], '#cfdfe2', { sides: 40 });
        room.line(
            [
                [8, 10, BACK + 3.6],
                [8, 23, BACK + 3.6],
                [8, 24, BACK + 8],
                [8, 22, BACK + 9.4],
            ],
            0.9,
            '#c3cad1',
        );
        room.rod([15, 15], 1.2, [8, 40, BACK + 1.2], '#c9a05a', { sides: 48, turn: [Math.PI / 2, 0, 0] });
        room.rod([13.6, 13.6], 0.6, [8, 40, BACK + 2], '#d5e6ea', {
            sides: 48,
            turn: [Math.PI / 2, 0, 0],
            factor: 1.15,
        });
        room.rod([1.6, 1.8], 9, [-13, 15, BACK + 11], '#4f8f9a');
        room.rod([0.8, 0.8], 2.4, [-13, 20.6, BACK + 11], '#f0ece2');
        room.rod([2.2, 2.2], 6.4, [31, 13.4, BACK + 10], '#d9a13f');
        for (const [dx, color] of [
            [-0.8, '#e2574c'],
            [0.9, '#3f8fc9'],
        ] as const) {
            room.rod([0.35, 0.35], 9, [31 + dx, 19, BACK + 10], color, { turn: [0, 0, -dx * 0.2] });
        }
        // Towels on a rail.
        room.line(
            [
                [36, 38, BACK + 4],
                [66, 38, BACK + 4],
            ],
            0.7,
            '#c3cad1',
        );
        room.box([13, 27, 2], [44, 25.4, BACK + 4.4], '#d98a6a', { soft: 0.8 });
        room.box([13, 3, 2.2], [44, 17, BACK + 4.5], '#f3e3d4', { soft: 0.3 });
        room.box([11, 21, 2], [59, 28, BACK + 4.4], '#7fa7a0', { soft: 0.8 });
        for (const x of [-9, 25]) {
            kit.ball(3, [x, 42, BACK + 6], room.burning([3.4, 2.9, 2]), { of: 'shining', sides: 20 });
            room.rod([1.2, 1.6], 3.4, [x, 38.2, BACK + 5], '#c9a05a');
        }
    },
    bedroom: room => {
        const { kit, light } = room;
        const [x, z] = [-14, -74];
        room.box([5, 36, 40], [x - 37, FLOOR + 20, z], '#8f5b34', { soft: 1.2 });
        room.box([72, 9, 38], [x, FLOOR + 8, z], '#a06a3e', { soft: 0.8 });
        room.box([70, 9, 36], [x, FLOOR + 16, z], '#fbf3e6', { soft: 3 });
        room.box([46, 6, 39], [x + 13, FLOOR + 20.4, z], '#6f8fae', { soft: 2.6 });
        room.box([9, 6.6, 39.4], [x - 10, FLOOR + 20.6, z], '#f4ead8', { soft: 2.8 });
        for (const back of [-9, 9]) {
            room.box([15, 7, 16], [x - 26, FLOOR + 23, z + back], '#ffffff', { soft: 3.2, turn: [0, 0, 0.2] });
        }
        // A wardrobe with two doors, and the lamp on the chest before it.
        room.box([40, 78, 22], [62, FLOOR + 39, BACK + 11], '#b57c4a', { soft: 0.8 });
        for (const side of [-1, 1]) {
            room.box([17.6, 70, 1], [62 + side * 9.4, FLOOR + 40, BACK + 22.4], '#c28a56', { soft: 0.5 });
            room.rod([0.6, 0.6], 8, [62 + side * 2.6, FLOOR + 40, BACK + 24], '#e0cfa8');
        }
        room.box([18, 20, 16], [29, FLOOR + 10, BACK + 12], '#8f5b34', { soft: 0.7 });
        room.ball(0.8, [29, FLOOR + 13, BACK + 20.6], '#e0cfa8');
        room.rod([3.2, 4], 1.4, [29, FLOOR + 21, BACK + 12], '#6a4428');
        room.rod([0.8, 0.8], 12, [29, FLOOR + 27, BACK + 12], '#6a4428');
        kit.rod(
            [4.4, 8.4],
            10,
            [29, FLOOR + 37, BACK + 12],
            room.isLit ? at => times([2.9, 2.2, 1.25], 1.2 - 0.04 * (at.y - FLOOR - 32)) : light('#e4dccb'),
            { of: 'shining', sides: 34 },
        );
        room.picture([-10, 47], [30, 19]);
    },
    children: room => {
        const { kit, light } = room;
        // Bunting from wall to wall.
        const cord = Array.from({ length: 19 }, (_, index): Three => {
            const share = index / 18;
            return [ROOM.left + share * 150, 64 - Math.sin(share * Math.PI) * 13, -66];
        });
        room.line(cord, 0.4, '#7a4f2c');
        cord.slice(1, -1).forEach(([x, y, z], index) =>
            kit.panel(
                [
                    [x - 3.6, y, z],
                    [x, y - 10, z + 0.4],
                    [x + 3.6, y, z],
                ],
                light(['#c24f3a', '#3f8fa0', '#e2a531', '#6d9a4c'][index % 4], 1.12),
                'shining',
            ),
        );
        // A chest of drawers with a bear on it.
        room.box([48, 31, 18], [-6, FLOOR + 17, BACK + 10], '#efe7d6', { soft: 0.8 });
        ['#c24f3a', '#3f8fa0', '#e2a531', '#6d9a4c'].forEach((color, index) => {
            const [x, y] = [-17.5 + (index % 2) * 23, FLOOR + 10 + Math.floor(index / 2) * 14];
            room.box([21, 12, 1.2], [x, y, BACK + 19.4], color, { soft: 0.6 });
            room.ball(1.1, [x, y, BACK + 20.6], '#f6eddc');
        });
        const [x, y, z] = [-14, FLOOR + 33, BACK + 11];
        room.ball([6, 6.6, 5], [x, y + 6, z], '#a56a3a');
        room.ball(4.7, [x, y + 15, z + 0.6], '#b0743f');
        room.ball([2.3, 1.9, 1.6], [x, y + 13.8, z + 4.6], '#d9ac78');
        for (const side of [-1, 1]) {
            room.ball(1.8, [x + side * 3.7, y + 19, z], '#a56a3a');
            room.ball([2.2, 4.6, 2.2], [x + side * 6, y + 7, z + 1.6], '#b0743f', { turn: [0, 0, side * 0.6] });
            room.ball([2.5, 2.5, 4.4], [x + side * 3.6, y + 1.8, z + 4.6], '#b0743f');
            room.ball(0.6, [x + side * 1.6, y + 16, z + 4.8], '#241a14');
        }
        room.box([8, 8, 8], [8, y + 4, z], '#e2a531', { soft: 0.6 });
        room.box([7, 7, 7], [9, y + 11.5, z], '#c24f3a', { soft: 0.6, turn: [0, 0.4, 0] });
        // A horse on rockers.
        const [hx, hy, hz] = [52, FLOOR, -66];
        const wood = '#9a5f34';
        room.ball([13, 7, 6], [hx, hy + 22, hz], wood);
        room.box([5.4, 17, 5], [hx - 11, hy + 32, hz], wood, { soft: 1.8, turn: [0, 0, 0.5] });
        room.box([13, 6, 5], [hx - 18.4, hy + 39, hz], wood, { soft: 2.2, turn: [0, 0, 0.35] });
        room.box([2.4, 17, 2.4], [hx - 8.4, hy + 35, hz], '#e9dcc4', { soft: 0.8, turn: [0, 0, 0.5] });
        room.box([9, 2.4, 9], [hx + 1, hy + 28.6, hz], '#c24f3a', { soft: 1 });
        room.box([1.8, 13, 2.4], [hx + 14, hy + 20, hz], '#e9dcc4', { soft: 0.8, turn: [0, 0, 0.4] });
        for (const [dx, dz] of [
            [-9, -4],
            [-9, 4],
            [9, -4],
            [9, 4],
        ]) {
            room.rod([1.5, 1.1], 17, [hx + dx * 1.1, hy + 11, hz + dz], wood, { turn: [0, 0, dx * 0.02] });
        }
        for (const side of [-1, 1]) {
            const rocker = Array.from({ length: 9 }, (_, index): Three => {
                const across = (index / 8 - 0.5) * 2;
                return [hx + across * 20, hy + 1.4 + across * across * 5, hz + side * 5];
            });
            room.line(rocker, 1.1, '#c24f3a');
        }
        room.pendant(38, 50, -44, '#3f8fa0');
    },
    study: room => {
        const { kit, light, isLit } = room;
        const top = 10;
        room.box([112, 3, 30], [30, top - 1.5, BACK + 22], '#8a5530', { soft: 0.6 });
        for (const x of [-22, 82]) {
            room.box([3, top - FLOOR - 3, 26], [x, (top + FLOOR - 3) / 2, BACK + 22], '#7a4a29', { soft: 0.4 });
        }
        room.box([24, 21, 24], [66, FLOOR + 11, BACK + 20], '#9a6236', { soft: 0.6 });
        for (const row of [0, 1]) {
            room.box([21, 8.4, 1], [66, FLOOR + 6.4 + row * 9.6, BACK + 32.4], '#a87044', { soft: 0.4 });
            room.box([6, 1, 1], [66, FLOOR + 6.4 + row * 9.6, BACK + 33.4], '#d8c49a', { soft: 0.3 });
        }
        // The screen, its keyboard, a cup.
        room.box([36, 22, 1.8], [56, top + 18, BACK + 14], '#2c3037', { soft: 0.7 });
        kit.box([33, 19, 0.4], [56, top + 18, BACK + 15.1], isLit ? [0.62, 0.92, 1.08] : light('#4a5560'), {
            of: 'shining',
            soft: 0,
        });
        if (isLit) {
            for (const [row, wide] of [15, 22, 11, 19].entries()) {
                kit.box([wide, 1.2, 0.3], [44 + wide / 2, top + 24 - row * 4, BACK + 15.5], [0.2, 0.42, 0.55], {
                    of: 'shining',
                    soft: 0,
                });
            }
        }
        room.box([3.4, 8, 1.6], [56, top + 4, BACK + 13], '#2c3037', { soft: 0.4 });
        room.box([14, 0.8, 9], [56, top + 0.4, BACK + 14], '#2c3037', { soft: 0.3 });
        room.box([25, 1, 8], [54, top + 0.6, BACK + 28], '#e9e3d8', { soft: 0.3 });
        room.rod([2.2, 1.9], 5, [79, top + 2.5, BACK + 26], '#b8432f');
        // A lamp with a bent arm.
        room.rod([4, 4.6], 1.2, [2, top + 0.6, BACK + 16], '#3f6f7c', { sides: 28 });
        room.line(
            [
                [2, top + 1, BACK + 16],
                [-4, top + 15, BACK + 17],
                [9, top + 25, BACK + 19],
            ],
            0.7,
            '#3f6f7c',
        );
        room.rod([2, 5.4], 6.4, [11.6, top + 22, BACK + 20], '#3f6f7c', { turn: [0, 0, 0.5], sides: 28 });
        kit.ball(2.3, [12.8, top + 19.6, BACK + 20], room.burning([3.6, 2.9, 1.8]), { of: 'shining' });
        // Books on two boards.
        const spines = ['#b4482f', '#4f7a75', '#d98a35', '#7a5236', '#e0c48a', '#5b6f95', '#8d3a4a', '#6d8a4c'];
        for (const [board, y] of [43, 25].entries()) {
            room.box([50, 1.6, 11], [-10, y, BACK + 5.8], '#7a4a29', { soft: 0.3 });
            let x = -32;
            for (let book = 0; x < 11; book++) {
                const wide = 2.4 + ((book * 5 + board) % 4) * 0.6;
                const high = 10 + ((book * 7 + board * 3) % 5);
                room.box(
                    [wide, high, 8],
                    [x + wide / 2, y + 0.8 + high / 2, BACK + 5.6],
                    spines[(book * 3 + board) % 8],
                    {
                        soft: 0.3,
                    },
                );
                x += wide + 0.25;
            }
        }
        chair(room, 34, BACK + 44, '#3f5f78');
    },
    laundry: room => {
        const { kit, light } = room;
        const front = BACK + 28;
        for (const [x, color] of [
            [2, '#f7f5ee'],
            [36, '#eceae2'],
        ] as const) {
            room.box([31, 37, 26], [x, FLOOR + 18.5, BACK + 14], color, { soft: 1.4 });
            kit.box([29, 6, 0.8], [x, FLOOR + 32.6, front - 0.8], light('#dcdcd6'), { of: 'shining', soft: 0.3 });
            room.ball(1.3, [x + 10, FLOOR + 32.6, front], '#6d7780');
            room.box([8, 2.6, 0.6], [x - 8, FLOOR + 32.6, front], '#4a5560', { soft: 0.2 });
            kit.ring([9, 1.7], [x, FLOOR + 16, front - 0.4], light('#aab4bb', 1.05), { of: 'shining', sides: 40 });
            kit.ball(1, [x, FLOOR + 16, front - 1.4], light('#3f5160'), {
                of: 'shining',
                sides: 28,
                stretch: [8.2, 8.2, 2.4],
            });
            kit.ball(1, [x - 2.6, FLOOR + 18.6, front + 0.4], light('#9fb6c4', 1.1), {
                of: 'shining',
                stretch: [2.6, 1.6, 0.8],
            });
        }
        const top = FLOOR + 37;
        room.box([21, 11, 15], [38, top + 5.5, BACK + 13], '#c49a62', { soft: 1.4 });
        room.ball([8, 3.6, 5.6], [35, top + 11.4, BACK + 13], '#f2ead8');
        room.ball([5.6, 3.2, 5], [43, top + 11.6, BACK + 14], '#5f86a0');
        room.rod([2.6, 3], 10, [-6, top + 5, BACK + 12], '#4f8fc0');
        room.rod([1.5, 1.5], 2, [-6, top + 11, BACK + 12], '#e2574c');
        room.rod([2.4, 2.8], 8, [2, top + 4, BACK + 14], '#e9e4da');
        // Washing on a line.
        const cord = Array.from({ length: 11 }, (_, index): Three => {
            const share = index / 10;
            return [-20 + share * 122, 58 - Math.sin(share * Math.PI) * 4, -52];
        });
        room.line(cord, 0.35, '#6a5a4a');
        for (const [x, wide, high, color] of [
            [44, 13, 17, '#c76a4a'],
            [60, 12, 20, '#f2ead8'],
            [75, 13, 16, '#5f86a0'],
        ] as const) {
            room.box([wide, high, 0.9], [x, 54 - high / 2, -52], color, { soft: 0.4 });
            for (const side of [-1, 1]) {
                room.box([0.9, 3, 1.4], [x + side * wide * 0.36, 54.4, -52], '#d9a86a', { soft: 0.2 });
            }
        }
        // Boards with boxes, as a garage has them.
        room.box([40, 1.6, 12], [-14, 38, BACK + 6.4], '#8a5c36', { soft: 0.3 });
        for (const [x, wide, high, color] of [
            [-26, 12, 9, '#a5744a'],
            [-12, 10, 12, '#5b6f7c'],
            [-1, 9, 8, '#b8863f'],
        ] as const) {
            room.box([wide, high, 9], [x, 39 + high / 2, BACK + 6.4], color, { soft: 0.5 });
        }
        kit.ball(3, [24, 60, -58], room.burning([3.6, 3, 1.9]), { of: 'shining' });
        room.rod([1.8, 2.2], 4, [24, 64.6, -58], '#4a3426');
    },
};

/** The room behind the window. */
export const nearRoomPart = partOf(
    'nearRoom',
    function* putNearRoom(
        kit: Kit,
        interior: Interior,
        isLit: boolean,
        { glass, christmas }: { readonly glass: Glass; readonly christmas: boolean },
    ) {
        const { left, right, top } = NEAR_WINDOW;
        const lamp: Three = [(left + right) / 2, top - 4, FRONT - 42];
        const light = roomLight(isLit, lamp, 66, { ...glass, dim: glass.dim * 1.6 }, FRONT, 70);
        const room = new Furnisher(kit, light, isLit);
        putNear(kit, () => FURNISH[interior](room, christmas));
        yield;
        // Last: by now it is known what stands where.
        putNear(kit, () => room.shell(LOOKS[interior]));
        yield;
    },
);
