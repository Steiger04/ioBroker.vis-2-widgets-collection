/**
 * What is to be seen of a room behind its window: walls, floor and ceiling, and the things the drawing has there.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/interior
 */
import type { Interior } from '../../../drawing/places';
import type { Kit, Three } from '../kit/Kit';
import type { Opening } from '../kit/outlines';
import { shape } from '../kit/shapes';
import type { Glass } from '../look/light';
import { roomLight, type RoomLight } from '../look/roomLight';

/** How far a room reaches back. */
const DEEP = 74;

/** How far a room reaches beyond its window: to the left more, as the eye looks in from the right. */
const BEYOND = { left: 34, right: 5, below: 12, above: 6 } as const;

/** The colours of the walls, the floors and of what stands in the rooms. */
const LOOKS: Readonly<Record<Interior, { readonly wall: string; readonly floor: string }>> = {
    study: { wall: '#e8cfa0', floor: '#9a6236' },
    bath: { wall: '#dcead9', floor: '#a9b9b4' },
    bedroom: { wall: '#eecdb0', floor: '#a87448' },
    children: { wall: '#f3dc9c', floor: '#b17c4a' },
    kitchen: { wall: '#f6dfae', floor: '#b98a5c' },
    hall: { wall: '#ecd0a4', floor: '#8f6038' },
    living: { wall: '#ecca98', floor: '#8a5a34' },
    laundry: { wall: '#f2dca4', floor: '#9aa3a4' },
};

/** Where a thing of a room is put: shares of its window from the left and from the sill, and how far back. */
type Place = (across: number, up: number, back?: number) => Three;

/** What puts the things of a room. */
interface Furnishing {
    readonly kit: Kit;
    readonly at: Place;
    readonly light: RoomLight;
    readonly width: number;
    readonly height: number;
    readonly christmas: boolean;
    /** Where its side walls are. */
    readonly between: readonly [left: number, right: number];
}

/** A box of a room, its middle a share of the window; what does not fit between the walls ends there. */
function block(
    { kit, light, between }: Furnishing,
    [wide, high, deep]: Three,
    [x, y, z]: Three,
    color: string,
    factor = 1,
): void {
    const [left, right] = [Math.max(between[0], x - wide / 2), Math.min(between[1], x + wide / 2)];
    if (right > left) {
        kit.box([right - left, high, deep], [(left + right) / 2, y, z], light(color, factor), {
            of: 'shining',
            soft: 0.8,
        });
    }
}

/** A lamp hanging from the ceiling. */
function pendant({ kit, at, light, height }: Furnishing, across: number, isLit: boolean): void {
    const [x, y, z] = at(across, 0.68, 34);
    kit.box([0.8, height * 0.5, 0.8], [x, y + height * 0.25 + 4, z], light('#5a4030', 0.5), { of: 'shining', soft: 0 });
    kit.rod([2.4, 8], 6.5, [x, y + 4, z], light('#b5542f', 1.1), { of: 'shining', sides: 18 });
    kit.ball(3.4, [x, y, z], isLit ? [3.4, 2.7, 1.6] : light('#8c96a0'), { of: 'shining' });
}

/** A plant in the corner of the living room. */
function plant({ at, kit, light }: Furnishing): void {
    const [x, y] = at(0.82, 0.1, 50);
    kit.rod([7, 5], 13, [x, y, -50], light('#d8c4a2'), { of: 'shining' });
    for (let leaf = 0; leaf < 9; leaf++) {
        const way = leaf * 2.4;
        const out = 5 + (leaf % 3) * 2.5;
        kit.ball(1, [x + Math.cos(way) * out, y + 15 + leaf * 3.2, -50 + Math.sin(way) * 4], light('#4f7d3c'), {
            of: 'shining',
            stretch: [4.4, 8.5, 2.4],
            turn: [0, 0, -Math.cos(way) * 0.8],
        });
    }
}

/** The Christmas tree in its place; its lights are on with those of the room. */
function christmasTree({ at, kit, light, height }: Furnishing, isLit: boolean): void {
    const [x, y] = at(0.8, 0.02, 40);
    const z = -40;
    const high = height * 0.86;
    kit.rod([2, 2], 10, [x, y + 2, z], light('#6a4428'), { of: 'shining' });
    const tiers = 5;
    for (let tier = 0; tier < tiers; tier++) {
        const share = tier / tiers;
        kit.rod(
            [2.5, 21 * (1 - share * 0.74)],
            high * 0.3,
            [x, y + 8 + high * (0.12 + share * 0.72), z],
            light(tier % 2 ? '#3f7a45' : '#356b3d', 1.1),
            {
                of: 'shining',
                sides: 14,
            },
        );
    }
    for (let one = 0; one < 26; one++) {
        const share = one / 26;
        const way = one * 2.4;
        const out = 20 * (1 - share * 0.86);
        const at2: Three = [x + Math.sin(way) * out, y + 6 + high * share * 0.92, z + Math.abs(Math.cos(way)) * out];
        if (one % 3) {
            kit.ball(1.25, at2, isLit ? [3.2, 2.5, 1.3] : light('#c9b88a'), { of: 'shining', sides: 7 });
        } else {
            kit.ball(2.3, at2, light(one % 2 ? '#d5483a' : '#e2b04a', 1.15), { of: 'shining', sides: 10 });
        }
    }
    kit.ball(3.4, [x, y + 9 + high, z], isLit ? [3, 2.5, 1.4] : light('#e2b04a'), { of: 'shining', sides: 8 });
}

const FURNISH: Readonly<Record<Interior, (room: Furnishing, isLit: boolean) => void>> = {
    kitchen: (room, isLit) => {
        const { at, width, height } = room;
        const [x, y] = at(0.5, 0.2, 58);
        block(room, [width * 1.7, height * 0.42, 20], [x, y - height * 0.16, -58], '#c48d58');
        block(room, [width * 1.7, 2.4, 22], [x, y + height * 0.06, -57], '#f0dcc0');
        block(room, [30, 17, 12], at(0.02, 0.86, 66), '#cf9a64');
        block(room, [24, 17, 12], at(0.42, 0.86, 66), '#d6a26c');
        // What stands on the counter: a pot, a kettle, bottles.
        const top = y + height * 0.06 + 1.2;
        const { kit, light } = room;
        kit.rod([6, 6], 9, [at(0.24, 0)[0], top + 4.5, -54], light('#8d3a2a'), { of: 'shining', sides: 18 });
        kit.ball(5.6, [at(0.66, 0)[0], top + 5, -54], light('#5f7480'), { of: 'shining' });
        kit.rod([1.4, 2.6], 15, [at(0.86, 0)[0], top + 7.5, -56], light('#4d6b3a'), { of: 'shining' });
        kit.rod([1.4, 2.4], 12, [at(0.93, 0)[0], top + 6, -54], light('#c98a34'), { of: 'shining' });
        pendant(room, 0.3, isLit);
        pendant(room, 0.72, isLit);
    },
    living: (room, isLit) => {
        const { at, height } = room;
        const sofa = at(0.26, 0.12, 52);
        block(room, [58, 15, 24], sofa, '#a5492f');
        block(room, [58, 17, 8], [sofa[0], sofa[1] + 13, -64], '#b85537');
        block(room, [8, 11, 24], [sofa[0] - 27, sofa[1] + 9, -52], '#98432b');
        block(room, [8, 11, 24], [sofa[0] + 27, sofa[1] + 9, -52], '#98432b');
        block(room, [13, 10, 5], [sofa[0] - 12, sofa[1] + 13, -54], '#e3b04e');
        block(room, [27, 20, 1.5], at(0.2, 0.74, 72), '#6d4526');
        block(room, [23, 16, 1.5], at(0.2, 0.74, 71), '#7f9c8c');
        (room.christmas ? christmasTree : plant)(room, isLit);
        pendant({ ...room, height: height * 0.6 }, 0.5, isLit);
    },
    study: (room, isLit) => {
        const { at, width } = room;
        const [x, y] = at(0.5, 0.2, 40);
        block(room, [width * 1.5, 3, 24], [x, y, -40], '#8a5530');
        block(room, [23, 16, 2], [at(0.72, 0)[0], y + 15, -46], '#3a3f48');
        block(room, [19, 12, 1], [at(0.72, 0)[0], y + 15, -44.6], isLit ? '#bfe3f2' : '#4a5560');
        block(room, [3, 7, 2], [at(0.72, 0)[0], y + 4, -46], '#3a3f48');
        // Books on a board.
        const board = at(0.06, 0.66, 70);
        block(room, [44, 2, 9], board, '#8a5530');
        ['#b4482f', '#4f7a75', '#d98a35', '#7a5236', '#e0c48a', '#5b6f95'].forEach((color, index) =>
            block(
                room,
                [3.6, 9 + (index % 3) * 2, 7],
                [board[0] - 16 + index * 5, board[1] + 6 + (index % 3), -70],
                color,
            ),
        );
        pendant(room, 0.4, isLit);
    },
    bedroom: (room, isLit) => {
        const { at, kit, light, width } = room;
        block(room, [width * 0.34, 60, 16], at(0.94, 0.3, 64), '#b57c4a');
        block(room, [1, 60, 1], [at(0.94, 0)[0], at(0, 0.3)[1], -55.5], '#7a4f2c');
        const bed = at(0.3, 0.05, 48);
        block(room, [58, 14, 34], bed, '#f4e6d2');
        block(room, [6, 32, 34], [bed[0] - 30, bed[1] + 8, -48], '#8f5b34');
        block(room, [16, 7, 24], [bed[0] - 18, bed[1] + 10, -50], '#ffffff');
        const [x, y] = at(0.62, 0.4, 58);
        kit.rod([1, 1], 22, [x, y - 11, -58], light('#6a4428'), { of: 'shining' });
        kit.rod([4, 7.5], 9, [x, y + 2, -58], isLit ? [2.6, 2, 1.2] : light('#c9c2b2'), { of: 'shining', sides: 18 });
    },
    children: (room, isLit) => {
        const { at, kit, light, width, height } = room;
        // Bunting along the ceiling.
        for (let flag = 0; flag < 7; flag++) {
            const share = flag / 6;
            const [x, y] = at(-0.1 + share * 1.15, 0.92 - Math.sin(share * Math.PI) * 0.12, 60);
            kit.rod([4.6, 0.2], 10, [x, y, -60], light(['#c24f3a', '#3f8fa0', '#e2a531'][flag % 3], 1.1), {
                of: 'shining',
                sides: 3,
                stretch: [1, 1, 0.2],
            });
        }
        block(room, [width * 0.5, 22, 14], at(0.12, 0.08, 64), '#e9e2d0');
        block(room, [12, 9, 1], [at(0.02, 0)[0], at(0, 0.1)[1], -56.4], '#c24f3a');
        block(room, [12, 9, 1], [at(0.2, 0)[0], at(0, 0.1)[1], -56.4], '#3f8fa0');
        // A bear on the chest.
        const [x, y] = at(0.12, 0.08 + 13 / height, 60);
        kit.ball(6, [x, y + 5, -60], light('#a56a3a'), { of: 'shining' });
        kit.ball(4.4, [x, y + 13, -60], light('#b0743f'), { of: 'shining' });
        kit.ball(1.7, [x - 3.4, y + 17, -60], light('#a56a3a'), { of: 'shining' });
        kit.ball(1.7, [x + 3.4, y + 17, -60], light('#a56a3a'), { of: 'shining' });
        block(room, [18, 34, 14], at(0.86, 0.14, 62), '#7fa7a0');
        pendant(room, 0.55, isLit);
    },
    hall: (room, isLit) => {
        const { at, kit, light, height } = room;
        block(room, [40, 2, 3], at(0, 0.78, 72), '#7a4f2c');
        block(room, [10, height * 0.42, 6], at(-0.35, 0.54, 69), '#4f6f86');
        block(room, [9, height * 0.38, 6], at(0.35, 0.56, 69), '#b0533a');
        kit.ball(3, [...at(0.5, 0.94, 40)], isLit ? [3.4, 2.7, 1.6] : light('#8c96a0'), { of: 'shining' });
    },
    bath: (room, isLit) => {
        const { at, kit, light } = room;
        block(room, [24, 30, 2], at(0.1, 0.62, 72), '#cfe2e6', 1.15);
        block(room, [38, 5, 14], at(0.1, 0.2, 64), '#ffffff');
        block(room, [12, 26, 3], at(0.86, 0.5, 70), '#d98a6a');
        kit.rod([1.6, 1.6], 11, [...at(-0.12, 0.33, 60)], light('#4f8f9a'), { of: 'shining' });
        kit.rod([1.4, 1.8], 8, [...at(0.02, 0.3, 58)], light('#d9a13f'), { of: 'shining' });
        kit.ball(4, [...at(0.36, 0.96, 44)], isLit ? [3.2, 2.7, 1.8] : light('#8c96a0'), { of: 'shining' });
    },
    laundry: (room, isLit) => {
        const { at, kit, light } = room;
        const [x, y] = at(0.2, 0.2, 46);
        block(room, [24, 26, 20], [x, y, -46], '#f4f2ea');
        kit.ring([7, 1.6], [x, y + 1, -35.6], light('#8f9aa2'), { of: 'shining' });
        block(room, [24, 26, 20], [x + 28, y, -46], '#e6e4dc');
        const line = at(0.8, 0.86, 40);
        block(room, [40, 0.8, 0.8], line, '#6a5a4a');
        ['#c76a4a', '#f2ead8', '#5f86a0'].forEach((color, index) =>
            block(room, [8, 10, 1], [line[0] - 10 + index * 10, line[1] - 5, -40], color),
        );
        kit.ball(2.4, [...at(0.45, 0.98, 40)], isLit ? [3.4, 2.8, 1.7] : light('#8c96a0'), { of: 'shining' });
    },
};

/** A room as a box: from where to where it reaches, its front and how far back it goes. */
export interface Shell extends Opening {
    readonly front: number;
    readonly deep: number;
}

/**
 * Puts the walls, the floor and the ceiling of a room.
 *
 * @param kit - The kit.
 * @param room - How large it is.
 * @param light - Its light.
 * @param colors - The colours of its walls and its floor.
 * @param colors.wall - Of the walls.
 * @param colors.floor - Of the floor.
 */
export function putShell(
    kit: Kit,
    room: Shell,
    light: RoomLight,
    { wall, floor }: { readonly wall: string; readonly floor: string },
): void {
    const { left, right, bottom, top, front, deep } = room;
    const [width, height] = [right - left, top - bottom];
    const [x, y, z] = [(left + right) / 2, (bottom + top) / 2, front - deep / 2];
    const shell = { of: 'shining' } as const;
    const half = Math.PI / 2;
    kit.put(shape('sheet', width, height, 12, 8), [x, y, front - deep], light(wall), shell);
    const side = shape('sheet', deep, height, 8, 8);
    kit.put(side, [left, y, z], light(wall, 0.92), { ...shell, turn: [0, half, 0] });
    kit.put(side, [right, y, z], light(wall, 0.92), { ...shell, turn: [0, -half, 0] });
    const flat = shape('sheet', width, deep, 12, 8);
    kit.put(flat, [x, bottom, z], light(floor), { ...shell, turn: [-half, 0, 0] });
    kit.put(flat, [x, top, z], light('#f3e8d6', 0.8), { ...shell, turn: [half, 0, 0] });
}

/** The outer walls of a room. */
export interface RoomWalls extends Pick<Opening, 'left' | 'right'> {
    /** How far it reaches beyond its window to the right, where another opening looks into it. */
    readonly beyond?: number;
}

/**
 * Puts a room behind its window.
 *
 * @param kit - The kit.
 * @param interior - Which room.
 * @param window - Its window.
 * @param isLit - Whether its light is on.
 * @param front - The depth the room begins at.
 * @param walls - The outer walls: no room reaches beyond them.
 * @param now - What it is like just now.
 * @param now.glass - What falls in from outside.
 * @param now.christmas - Whether the Christmas tree stands in the living room.
 */
export function putInterior(
    kit: Kit,
    interior: Interior,
    window: Opening,
    isLit: boolean,
    front: number,
    walls: RoomWalls,
    { glass, christmas }: { readonly glass: Glass; readonly christmas: boolean },
): void {
    const { left, right, bottom, top } = window;
    const [width, height] = [right - left, top - bottom];
    const deep = DEEP + front;
    const light = roomLight(
        isLit,
        [left + width * 0.5, top - 8, front - deep * 0.45],
        Math.max(46, width * 0.62),
        glass,
    );
    const room = {
        left: Math.max(walls.left, left - BEYOND.left),
        right: Math.min(walls.right, right + (walls.beyond ?? BEYOND.right)),
        bottom: bottom - BEYOND.below,
        top: top + BEYOND.above,
    };
    putShell(kit, { ...room, front, deep }, light, LOOKS[interior]);
    const at: Place = (across, up, away = 60) => [left + across * width, bottom + up * height, -away];
    FURNISH[interior]({ kit, at, light, width, height, christmas, between: [room.left, room.right] }, isLit);
}
