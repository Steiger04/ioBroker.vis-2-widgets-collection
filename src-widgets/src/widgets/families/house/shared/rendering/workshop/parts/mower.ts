/**
 * A robotic mower and its station, as the drawing has them (`Mower`): what it does is seen on the mower itself.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/mower
 * @remarks
 * Its nose points to the right, its wheels stand on the ground. One that mows is a picture for itself, seen from both
 * sides, as it drives over the other one (`Apart`).
 */
import type { MowerLook } from '../../../drawing/Mower';
import type { Foot } from '../../outdoorsInSpace';
import { putGlow } from '../kit/glow';
import type { Kit, Leaf, Three } from '../kit/Kit';
import type { Shape } from '../kit/heap';
import { shape } from '../kit/shapes';
import { blanket, net, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import { putLine } from '../kit/ways';
import { partOf } from '../scenes/scene';

/** The colours of its hood and of the stripe on it; one that is off, or that nobody knows, has lost them. */
const HOODS = {
    on: ['#eef1f5', '#ef7d2a'],
    off: ['#959ca6', '#77716c'],
    unknown: ['#c3cad2', '#b9b1aa'],
} as const;

/** The light at its nose by what it does; none is lit on one that is off, or that nobody knows. */
const LIGHTS: Readonly<Partial<Record<MowerLook, string>>> = {
    mowing: '#58f093',
    returning: '#58f093',
    docked: '#58f093',
    ready: '#58f093',
    paused: '#ffb02e',
    stuck: '#ff3b26',
};

const ALARM = '#ff3a28';

/** Puts a wheel, seen from its side. */
function putWheel(kit: Kit, [x, y, z]: Three, radius: number, thick: number): void {
    const turn: Three = [Math.PI / 2, 0, 0];
    const front = Math.sign(z);
    kit.rod([radius, radius], thick, [x, y, z], '#222a35', { sides: 22, turn });
    kit.rod([radius * 0.55, radius * 0.55], thick + 0.8, [x, y, z], '#9aa6b3', { of: 'satin', sides: 16, turn });
    for (let tread = 0; tread < 12; tread++) {
        const way = (tread / 12) * Math.PI * 2;
        kit.box([2, 1.4, thick], [x + Math.cos(way) * radius, y + Math.sin(way) * radius, z], '#1a212b', {
            soft: 0.3,
            turn: [0, 0, way + Math.PI / 2],
        });
    }
    kit.ball(radius * 0.2, [x, y, z + front * (thick / 2 + 0.4)], '#5d6875', { of: 'satin', sides: 8 });
}

/** How high its hood is along it: up from the back, then long and low to the nose. */
const HOOD = [
    [-27, 13],
    [-20, 19.5],
    [-9, 21.4],
    [3, 19.6],
    [14, 15],
    [23, 11.2],
] as const;

function hoodAt(x: number): number {
    const next = HOOD.findIndex(([at]) => at >= x);
    if (next <= 0) {
        return HOOD[next < 0 ? HOOD.length - 1 : 0][1];
    }
    const [[from, low], [to, high]] = [HOOD[next - 1], HOOD[next]];
    const share = (x - from) / (to - from);
    return low + (high - low) * share * share * (3 - 2 * share);
}

/** A shell of its hood: flat above, round at all its edges, a little higher and narrower than the one below it. */
function hood(from: number, to: number, half: number, foot: number, lift: number): Shape {
    const [middle, reach] = [(from + to) / 2, (to - from) / 2];
    const lines = (count: number): number[] =>
        Array.from({ length: count }, (_, index) => (index / (count - 1)) * 2 - 1);
    /** A number from -1 to 1 along an edge that is as round as this. */
    const rounded = (at: number, by: number): [far: number, high: number] => {
        const way = (at * Math.PI) / 2;
        return [Math.sign(at) * Math.abs(Math.sin(way)) ** by, Math.abs(Math.cos(way)) ** by];
    };
    return net(lines(27), lines(23), (along, across) => {
        const [out, up] = rounded(along, 0.45);
        const [side, over] = rounded(across, 0.42);
        const x = middle + out * reach;
        return [x, foot + (hoodAt(x) + lift - foot) * over * up, -side * -half * (0.82 + 0.18 * up)];
    });
}

/** Puts the mower itself, its wheels at 0/0/0; its light is on the side that is near. */
function putBody(kit: Kit, look: MowerLook, near = 1): void {
    const [shell, panel] = HOODS[look === 'off' || look === 'unknown' ? look : 'on'];
    const satin = { of: 'satin', sides: 26 } as const;
    kit.box([49, 6.5, 29], [0, 7.6, 0], '#39424f', { of: 'satin', soft: 3 });
    // A dark seam all around, and the bumper.
    kit.put(hood(-28, 25.5, 17, 6, -8.4), [0, 0, 0], '#2a323d', satin);
    kit.put(hood(-26.5, 23.5, 15.8, 7, 0), [0, 0, 0], shell, satin);
    kit.put(hood(-19, 13, 10.4, 9, 1.5), [0, 0, 0], panel, satin);
    kit.ball(1, [22, 7.4, 0], '#39424f', { ...satin, stretch: [6, 3.6, 14.5] });
    // The knob to stop it.
    kit.rod([3.4, 3.8], 3.4, [-13, 22.6, 0], look === 'off' ? '#7b5550' : '#d9402f', { of: 'satin', sides: 16 });
    for (const side of [-1, 1]) {
        putWheel(kit, [-13.5, 7.6, side * 15.4], 7.6, 5);
        putWheel(kit, [16.5, 4.6, side * 12.4], 4.6, 3.6);
    }
    const light = LIGHTS[look];
    const at: Three = [20, 11.2, 8.6 * near];
    kit.ball(2.5, at, light ? times(toneOf(light), 1.5) : '#59636f', { of: light ? 'shining' : 'satin', sides: 12 });
    if (light) {
        putGlow(kit, [at[0], at[1], at[2] + 3 * near], 11, light, 0.6);
    }
}

/** Grass that flies behind it. */
function cuttings(kit: Kit, green: string): Leaf[] {
    return Array.from({ length: 34 }, () => {
        const far = kit.random() ** 1.4;
        return {
            at: [-25 - far * 20, 2.5 + kit.between(0, 1) * (4 + 13 * far), kit.between(-9, 13)],
            facing: [kit.between(-1, 1), kit.between(-0.2, 1), 1],
            size: kit.between(1.6, 2.9),
            long: 2,
            tone: kit.varied(green, 0.18),
        };
    });
}

/** Puts a sign above its nose: a disc before the eye. */
function putSign(kit: Kit, color: string, put: (at: Three) => void): void {
    const at: Three = [31, 34, 6];
    kit.rod([10.6, 10.6], 1.6, at, color, { of: 'shining', sides: 32, turn: [Math.PI / 2, 0, 0] });
    put([at[0], at[1], at[2] + 1.6]);
}

function putPause(kit: Kit): void {
    putSign(kit, '#ffc35c', ([x, y, z]) => {
        for (const side of [-1, 1]) {
            kit.box([3.4, 11, 1], [x + side * 3.3, y, z], '#14181e', { of: 'shining', soft: 0 });
        }
    });
}

/**
 * Puts the question mark of what nobody knows, a little before its disc.
 *
 * @param kit - The kit.
 * @param at - Its middle.
 * @param at.0 - How far to the right.
 * @param at.1 - How high.
 * @param at.2 - Its depth.
 */
export function putQuestionMark(kit: Kit, [x, y, z]: Three): void {
    const bow = Array.from({ length: 11 }, (_, index): Three => {
        const way = Math.PI * (1 - (index / 10) * 1.45);
        return [x + Math.cos(way) * 3.6, y + 2.9 + Math.sin(way) * 3.6, z];
    });
    putLine(kit, [...bow, [x, y - 1.4, z], [x, y - 2.8, z]], 1.05, '#ffffff', { of: 'shining', sides: 8 });
    kit.ball(1.45, [x, y - 6.2, z], '#ffffff', { of: 'shining', sides: 10 });
}

/** Puts one that can not go on: tilted before what it ran into, in a red that does not pulse. */
function putStuck(kit: Kit): void {
    kit.hinged([-20, 0, 0], [0, 0, 0.23], () => putBody(kit, 'stuck'));
    for (let clod = 0; clod < 26; clod++) {
        const out = kit.random() * 15;
        const way = kit.random() * Math.PI * 2;
        kit.ball(
            kit.between(3, 6.4) * (1.2 - out / 26),
            [25 + Math.cos(way) * out, Math.max(0, 7 - out * 0.5), Math.sin(way) * out + 3],
            kit.varied('#8a6a4a', 0.16),
            { of: 'plaster', sides: 8, stretch: [1.2, 0.8, 1] },
        );
    }
    // Around it and under it: it stays as white as it is.
    putGlow(kit, [2, 17, -17], 66, ALARM, 1);
    putGlow(kit, [2, 1.5, 9], 70, ALARM, 0.75, true);
}

/** How high its wheels stand: on the grass, and on the snow. */
const GRASSY = 1.5;
const SNOWY = 9;

/** A mower that stands. */
export const mowerPart = partOf(
    'gardenMower',
    function* putMower(kit: Kit, [x, z]: Foot, look: Exclude<MowerLook, 'mowing'>, snow: boolean) {
        kit.moved([x, snow ? SNOWY : GRASSY, z], [0, 0, 0], () => {
            if (look === 'stuck') {
                putStuck(kit);
            } else {
                putBody(kit, look);
            }
            if (look === 'paused') {
                putPause(kit);
            } else if (look === 'unknown') {
                putSign(kit, '#14181e', at => putQuestionMark(kit, at));
            }
        });
        yield;
    },
);

/** The station it charges in: a plate, and the pillar at its end. */
export const stationPart = partOf('gardenStation', function* putStation(kit: Kit, [x, z]: Foot, snow: boolean) {
    const y = snow ? 7.6 : 0.6;
    const satin = { of: 'satin' } as const;
    kit.box([60, 2.4, 38], [x, y + 0.6, z], '#59636f', { ...satin, soft: 1 });
    for (const side of [-1, 1]) {
        kit.box([48, 1.6, 3], [x - 4, y + 2.2, z + side * 12.4], '#6d7885', { ...satin, soft: 0.6 });
    }
    kit.box([9, 33, 24], [x + 29, y + 16.5, z], '#39424f', { ...satin, soft: 3 });
    kit.box([10, 5, 26], [x + 29, y + 31, z], '#4a5563', { ...satin, soft: 2 });
    kit.box([5.4, 9, 1], [x + 29, y + 21, z + 12.4], times(toneOf('#5fd18b'), 1.2), { of: 'shining', soft: 0.3 });
    kit.box([2.4, 7, 13], [x + 23.4, y + 11, z], '#c9a24e', { of: 'metal', soft: 0.6 });
    if (snow) {
        kit.put(blanket([14, 30, 7], 1.2, 2.2), [x + 29, y + 33, z], SNOW, { of: 'snow' });
    }
    yield;
});

/** The mower on its way, to the right and, beside it, to the left. */
export const drivingMowerPart = partOf(
    'gardenDriving',
    function* putDriving(kit: Kit, [x, z]: Foot, apart: number, green: string, snow: boolean) {
        const flying = cuttings(kit, green);
        const y = snow ? SNOWY : GRASSY;
        for (const way of [1, -1]) {
            const middle = x - (way * apart) / 2;
            // It takes its shadow along.
            kit.put(shape('sheet', apart - 2, 60, 1, 1), [middle, y - 0.6, z], '#000000', {
                of: 'shade',
                turn: [-Math.PI / 2, 0, 0],
            });
            kit.moved([middle, y, z], [0, way > 0 ? 0 : Math.PI, 0], () => putBody(kit, 'mowing', way));
            kit.leaves(
                'leaf',
                flying.map(leaf => ({ ...leaf, at: [middle + way * leaf.at[0], y + leaf.at[1], z + leaf.at[2]] })),
            );
            yield;
        }
    },
);
