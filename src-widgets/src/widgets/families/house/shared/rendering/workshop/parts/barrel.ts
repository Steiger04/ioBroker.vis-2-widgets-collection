/**
 * A Regentonne, as the drawing has it (`Barrel`): a window in its side shows how high the water stands.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/barrel
 * @remarks
 * In measures of the drawing around its foot. One nobody knows the level of has lost its colour, and its window has a
 * question mark and no water: an empty window is an empty barrel.
 */
import type { Kit } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { mixed, times, toneOf } from '../kit/tones';
import { partOf } from '../scenes/scene';
import { putQuestionMark } from './mower';

const COLORS = {
    known: { staves: '#4d8060', hoops: '#2f5540', window: '#14231f' },
    unknown: { staves: '#9aa8a0', hoops: '#7d8a83', window: '#5c6a66' },
} as const;

/** Its height, and how far its side is out at a height. */
const HIGH = 55;
const outAt = (y: number): number => 17 + 4 * Math.sin((Math.PI * Math.min(1, Math.max(0, y / HIGH))) ** 0.95);

/** The window in its side: its foot, its height and its width, how far before the middle it is. */
const WINDOW = { from: 7, high: 42, wide: 13, z: 20.6 } as const;

/** The barrel. How bright its water is depends on the hour: it is a sign and is read by night as well. */
export const barrelPart = partOf(
    'gardenBarrel',
    function* putBarrel(kit: Kit, level: number | undefined, snow: boolean, bright: number) {
        const colors = COLORS[level === undefined ? 'unknown' : 'known'];
        const satin = { of: 'satin', sides: 30 } as const;
        const rings = 11;
        for (let ring = 0; ring < rings; ring++) {
            const [from, to] = [(HIGH * ring) / rings, (HIGH * (ring + 1)) / rings];
            kit.rod([outAt(to), outAt(from)], to - from, [0, (from + to) / 2, 0], colors.staves, satin);
        }
        // The staves.
        for (let stave = 0; stave < 18; stave++) {
            const way = (stave / 18) * Math.PI * 2 + 0.17;
            kit.box(
                [1, HIGH - 6, 1.2],
                [Math.sin(way) * 20.4, HIGH / 2, Math.cos(way) * 20.4],
                times(toneOf(colors.staves), 0.68),
                { of: 'satin', soft: 0.2, turn: [0, way, 0] },
            );
        }
        yield;
        for (const y of [13, 43]) {
            kit.rod([outAt(y) + 1.1, outAt(y) + 1.1], 3.6, [0, y, 0], colors.hoops, satin);
        }
        kit.rod([20.6, 21.4], 5.4, [0, HIGH + 1.6, 0], colors.hoops, satin);
        kit.rod([16, 20], 2.6, [0, HIGH + 5, 0], times(toneOf(colors.hoops), 1.2), satin);
        kit.rod([3, 3.4], 2.6, [0, HIGH + 7.2, 0], colors.hoops, { of: 'satin', sides: 14 });
        // The tap.
        kit.rod([1.3, 1.3], 7, [13, 10, 19.4], '#c2a04e', { of: 'metal', sides: 10, turn: [Math.PI / 2, 0, 0] });
        kit.rod([1.2, 1.2], 4, [13, 8.4, 22.6], '#c2a04e', { of: 'metal', sides: 10 });
        yield;
        const { from, high, wide, z } = WINDOW;
        const middle = from + high / 2;
        kit.box([wide + 4, high + 4, 5], [0, middle, z - 1.6], colors.hoops, { of: 'satin', soft: 1.8 });
        kit.box([wide, high, 1], [0, middle, z + 1], times(toneOf(colors.window), bright), { of: 'shining', soft: 0 });
        if (level === undefined) {
            kit.moved([0, 0, 0], [0, 0, 0], () => putQuestionMark(kit, [0, middle + 1, z + 3]));
        } else if (level > 0) {
            const full = (high * Math.min(100, level)) / 100;
            const [deep, light] = [times(toneOf('#2f95e6'), bright), times(toneOf('#7ccbff'), bright)];
            kit.box(
                [wide - 2.4, full, 1],
                [0, from + full / 2, z + 1.7],
                at => mixed(deep, light, Math.min(1, Math.max(0, (at.y - from) / high))),
                { of: 'shining', soft: 0 },
            );
            kit.box([wide - 2.4, 1.3, 1], [0, from + full - 0.6, z + 2], times(toneOf('#e2f5ff'), bright), {
                of: 'shining',
                soft: 0,
            });
        }
        if (snow) {
            kit.put(blanket([40, 40, 11], 2, 4), [0, HIGH + 5, 0], SNOW, { of: 'snow' });
        }
        yield;
    },
);
