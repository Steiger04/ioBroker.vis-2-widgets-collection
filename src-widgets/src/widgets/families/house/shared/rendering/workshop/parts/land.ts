/**
 * The land around a house, as the drawing has it (`Garden`): the lawn on a low hill, two trees beside the house, firs
 * behind it, and hills in the haze.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/land
 * @remarks
 * What stands behind the house is placed by where it is to be seen: the plan of the drawing, reckoned back to its depth.
 */
import type { Eye } from '../../pictureSpace';
import { foliage, putFir, putTree, together } from '../kit/growth';
import type { Tone } from '../kit/heap';
import type { Kit, Leaf } from '../kit/Kit';
import { shape } from '../kit/shapes';
import { lit, mixed, times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';

/** The colour of the lawn against that of the drawing: the blue of the sky lies on it, so it is made warmer. */
const IN_THE_SUN = { ground: [1.08, 0.92, 0.66], blade: [1.16, 1.02, 0.74] } as const;

/** Where a thing stands at a depth that is to be seen at an x of the picture, and how high for one of a height there. */
const behind = (eye: Eye, x: number, depth: number, height: number): { x: number; height: number } => {
    const further = (eye.away - depth) / eye.away;
    return { x: eye.x + (x - eye.x) * further, height: height * further };
};

/** How high the ground lies: flat around the house, then falling away behind it. */
export function groundAt(x: number, z: number): number {
    const away = Math.max(0, -z - 520);
    const aside = Math.max(0, Math.abs(x) - 700);
    const swell = Math.min(1, (away + aside) / 400) * Math.sin(x * 0.004 + z * 0.003) * 14;
    return swell - Math.min(420, away * away * 0.00032) + Math.min(26, aside * 0.03);
}

/** The ground itself and the hills in the distance. */
export const groundPart = partOf(
    'ground',
    function* putGround(kit: Kit, eye: Eye, colors: Pick<Colors, 'groundFar' | 'groundNear' | 'hillFar' | 'hillNear'>) {
        const [wide, deep, across, down] = [6400, 2700, 100, 54];
        const flat = shape('sheet', wide, deep, across, down);
        const positions = new Float32Array(flat.positions.length);
        for (let index = 0; index < positions.length; index += 3) {
            const x = flat.positions[index];
            const z = -flat.positions[index + 1] - 700;
            positions.set([x, groundAt(x, z), z], index);
        }
        kit.put(
            { positions, normals: Float32Array.from(positions, (_, index) => (index % 3 === 1 ? 1 : 0)) },
            [0, 0, 0],
            lit(mixed(toneOf(colors.groundNear), toneOf(colors.groundFar), 0.35), IN_THE_SUN.ground),
            { of: 'lawn' },
        );
        yield;
        // Two chains of hills, each a row of long backs.
        for (const [depth, high, length, color] of [
            [-3300, 148, 460, colors.hillFar],
            [-1900, 112, 600, colors.hillNear],
        ] as const) {
            for (let x = -1900; x < 2400; x += length * 0.62) {
                const seen = behind(eye, x + kit.between(-40, 40), depth, 1);
                const back = high * kit.between(0.82, 1.24);
                // Its ridge is seen at the height `back`.
                const ridge = eye.up + (back - eye.up) * seen.height;
                kit.ball(100, [seen.x, ridge - 420, depth], kit.varied(color, 0.03), {
                    sides: 40,
                    stretch: [(length * seen.height) / 100, 4.2, 2.6],
                });
            }
        }
    },
);

/** The firs behind the house: where each is seen, its height there and its depth. */
const FIRS = [
    [-262, 158, -430],
    [-338, 206, -520],
    [340, 168, -480],
    [402, 226, -620],
    [-420, 164, -700],
    [476, 178, -760],
    [-505, 232, -640],
    [560, 236, -700],
    [-610, 180, -820],
    [-700, 214, -720],
    [650, 170, -860],
    [745, 210, -760],
    [-860, 190, -800],
    [890, 230, -820],
] as const;

/** The two trees beside the house. */
const TREES = [
    [-438, 318, -40],
    [500, 300, -90],
] as const;

/** Trees and firs. */
export const treesPart = partOf(
    'trees',
    function* putTrees(
        kit: Kit,
        eye: Eye,
        colors: Pick<Colors, 'leaf' | 'leafDark' | 'leafLight' | 'trunk'>,
        needles: readonly string[],
    ) {
        for (const [seenX, seenHeight, depth] of TREES) {
            const { x, height } = behind(eye, seenX, depth, seenHeight);
            putTree(kit, [x, groundAt(x, depth), depth], height, {
                leaves: [colors.leafDark, colors.leaf, colors.leafLight],
                trunk: colors.trunk,
            });
            yield;
        }
        const all: Iterable<Leaf>[] = [];
        for (const [seenX, seenHeight, depth] of FIRS) {
            const { x, height } = behind(eye, seenX, depth, seenHeight);
            all.push(putFir(kit, [x, groundAt(x, depth) - 4, depth], height, needles, colors.trunk));
            yield;
        }
        kit.leaves('leaf', together(all));
    },
);

/** The middle of the path to the front door. */
const pathAt = (z: number): number => -41 - Math.max(0, z - 60) ** 1.35 * 0.05;

/**
 * Whether something else than grass is at a point of the ground: the house, the path, the drive.
 *
 * @param x - Where.
 * @param z - Where.
 * @returns Whether it is.
 */
export const isPaved = (x: number, z: number): boolean =>
    (x > -238 && x < 176 && z < 5) ||
    (x > 166 && x < 306 && z < -30) ||
    (x > 184 && x < 288 && z < 700) ||
    (Math.abs(x - pathAt(z)) < 40 && z > 40);

/**
 * The blades of the lawn: denser towards the eye, where a blade is seen.
 *
 * @yields {Leaf} One after the other.
 */
function* bladesOf(kit: Kit, greens: readonly Tone[]): Iterable<Leaf> {
    for (let blades = 0; blades < 52000;) {
        const x = kit.between(-1250, 1400);
        const z = 520 - kit.random() ** 1.5 * 1050;
        if (!isPaved(x, z)) {
            blades++;
            yield {
                at: [x, groundAt(x, z), z],
                facing: [0, 1, 0],
                size: kit.between(3.4, 7),
                tone: times(kit.one(greens), kit.between(0.92, 1.08)),
            };
        }
    }
}

/** The path, the drive, the lawn and what grows at the wall. */
export const lawnPart = partOf(
    'lawn',
    function* putLawn(kit: Kit, colors: Pick<Colors, 'groundFar' | 'groundNear' | 'leaf' | 'leafDark' | 'leafLight'>) {
        const stone = { of: 'plaster', soft: 2.2 } as const;
        for (let z = 74; z < 620; z += 31) {
            for (const side of [-1, 1]) {
                kit.box(
                    [36, 5, 27],
                    [pathAt(z) + side * 19 + kit.between(-2, 2), 1.4, z + kit.between(-2, 2)],
                    kit.varied('#cbc2b2', 0.07),
                    { ...stone, turn: [0, kit.between(-0.05, 0.05), 0] },
                );
            }
        }
        for (let z = -20; z < 620; z += 29) {
            for (let column = 0; column < 4; column++) {
                kit.box([24.6, 5, 27.6], [198 + column * 25.4, 1, z], kit.varied('#b7b3ac', 0.05), stone);
            }
        }
        yield;
        const greens = [0, 0.3, 0.6].map(share =>
            lit(mixed(toneOf(colors.groundNear), toneOf(colors.groundFar), share), IN_THE_SUN.blade),
        );
        kit.leaves('blade', bladesOf(kit, greens));
        // Low shrubs under the large window, beside the garage and at the corner.
        const shrubs = [
            [66, 13, 13],
            [96, 17, 14],
            [130, 15, 13],
            [156, 11, 15],
            [-222, 13, 13],
            [316, 20, -50],
            [338, 14, -30],
        ] as const;
        const leaves = shrubs.map(([x, radius, z]) => {
            kit.ball(radius * 0.8, [x, radius * 0.7, z], colors.leafDark);
            return foliage(kit, [x, radius * 0.75, z], radius, {
                count: 260,
                size: 5.4,
                colors: [colors.leafDark, colors.leaf, colors.leafLight],
            });
        });
        kit.leaves('leaf', together(leaves));
    },
);
