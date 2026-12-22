/**
 * The land around a house, as the drawing has it (`Garden`): the lawn on a low hill, two trees beside the house, firs
 * behind it, and hills in the haze.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/land
 * @remarks
 * What stands behind the house is placed by where it is to be seen: the plan of the drawing, reckoned back to its depth.
 */
import type { Eye } from '../../pictureSpace';
import { foliage, putFir, together } from '../kit/growth';
import { later, type Tone } from '../kit/heap';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { shape } from '../kit/shapes';
import { net, SNOW } from '../kit/snow';
import { lit, mixed, times, toneOf } from '../kit/tones';
import { putTree, type TreeLook } from '../kit/trees';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';

/** The needles of the firs: warmer than those of the drawing, which stand against the sky alone. */
export const NEEDLES = ['#4a7c4c', '#598c56', '#6b9d60', '#416f45'] as const;

/** What a lawn is coloured by. */
interface LawnColors extends Pick<Colors, 'groundFar' | 'groundNear'> {
    /** Whether it rests: it is pale, and hoar frost lies on some of its blades. */
    readonly rests: boolean;
    /** Whether the stripes of a mower are on it. */
    readonly mown?: true;
}

/** How wide a stripe is that a mower leaves, and how much lighter every other one is. */
const STRIPE = { wide: 74, lighter: 0.15 } as const;

/** Whether an x of a mown lawn is in a lighter stripe: there the blades lie away from the eye. */
const isLighter = (x: number): boolean => Math.floor(x / STRIPE.wide) % 2 !== 0;
const mownAt = (x: number): number => (isLighter(x) ? 1 + STRIPE.lighter : 1);

/** The colour of a growing lawn against that of the drawing: the blue of the sky lies on it, so it is made warmer. */
const GROWING = { ground: [1.08, 0.92, 0.66], blade: [1.16, 1.02, 0.74] } as const;

/** That of one that rests: greener than the drawing, which has it almost brown. */
const RESTING = { ground: [0.8, 0.98, 0.84], blade: [0.98, 1.16, 0.98] } as const;

/** Hoar frost. */
const FROST = toneOf('#dfe9ea');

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

/** What stands on the land, and what leads to it: the land of each Bauform. */
export interface Grounds {
    /** The middle of the front door, where the path leads; none where there is no path. */
    readonly door?: number;
    /** The drive to the garage. */
    readonly drive?: { readonly left: number; readonly right: number };
    /** What the building takes: from where to where, and how far to the front. */
    readonly footprint: readonly (readonly [left: number, right: number, front: number])[];
    /** The two trees beside it and the firs behind it: how high they are against those of the house with the gable. */
    readonly growth: number;
    /** How high the hills are against those behind the house; as high where nothing is said. */
    readonly hills?: number;
    /** Low shrubs before its walls and at its corners: where each stands and how large it is. */
    readonly shrubs: readonly (readonly [x: number, radius: number, z: number])[];
    /** Where a parasol has its foot. */
    readonly parasol: readonly [x: number, z: number];
    /** Where a snowman stands and how large he is: beside the house, or before it where a terrace takes his place. */
    readonly snowman: Readonly<Record<'beside' | 'before', readonly [x: number, z: number, size: number]>>;
}

/** What of them its surface is made by. */
type Surface = Pick<Grounds, 'door' | 'drive' | 'footprint' | 'hills'>;

/** The middle of the path to the front door. */
const pathAt = (door: number, z: number): number => door - Math.max(0, z - 60) ** 1.35 * 0.05;

const between = (from: number, to: number, at: number): number => {
    const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
    return share * share * (3 - 2 * share);
};

/** Pieces of ground that something beside the house takes: no grass grows there and nothing else does. */
export type Taken = readonly (readonly [left: number, right: number, back: number, front: number])[];

/**
 * Whether a point of the ground is taken.
 *
 * @param taken - The pieces that are.
 * @param x - Where.
 * @param z - Where.
 * @returns Whether it lies in one of them.
 */
export const isTaken = (taken: Taken, x: number, z: number): boolean =>
    taken.some(([left, right, back, front]) => x > left && x < right && z > back && z < front);

/**
 * How high the snow lies: over everything, thinner where people walk and drive.
 *
 * @param grounds - The land.
 * @param x - Where.
 * @param z - Where.
 * @param taken - Where a floor lies over the ground.
 * @returns Its height.
 */
export function snowAt(grounds: Omit<Surface, 'footprint'>, x: number, z: number, taken: Taken = []): number {
    if (isTaken(taken, x, z)) {
        // Under a floor, which has snow of its own.
        return groundAt(x, z) + 1;
    }
    const drift = 1.6 * Math.sin(x * 0.021 + z * 0.013) + 1.1 * Math.sin(x * 0.047 - z * 0.036 + 1.4);
    const { door, drive: driven } = grounds;
    const path = z > 40 && door !== undefined ? 1 - between(24, 46, Math.abs(x - pathAt(door, z))) : 0;
    const drive = driven && z > -290 ? 1 - between(48, 64, Math.abs(x - (driven.left + driven.right) / 2)) : 0;
    if (drive && z < -40) {
        // None blows into the garage.
        return groundAt(x, z) + 0.6;
    }
    const worn = Math.max(path, drive);
    // Two tracks and a trodden path are a little uneven.
    const tread = worn * 0.5 * Math.sin(z * 0.16 + x * 0.05);
    return groundAt(x, z) + 8.5 + drift - worn * (6 + drift * 0.8) + tread;
}

/** Where the lines of the snow are: close together where it is seen near by. */
const linesFrom = (stops: readonly (readonly [from: number, step: number])[], to: number): number[] => {
    const lines: number[] = [];
    stops.forEach(([from, step], index) => {
        for (let at = from; at < (stops[index + 1]?.[0] ?? to); at += step) {
            lines.push(at);
        }
    });
    return [...lines, to];
};

function putSnow(kit: Kit, grounds: Surface, floors: Taken): void {
    const across = linesFrom(
        [
            [-3200, 120],
            [-900, 36],
            [-420, 11],
            [420, 36],
            [900, 120],
        ],
        3200,
    );
    const along = linesFrom(
        [
            [-2050, 90],
            [-420, 30],
            [-30, 11],
            [420, 40],
        ],
        660,
    );
    kit.put(
        net(across, along, (x, z) => [x, snowAt(grounds, x, z, floors), z]),
        [0, 0, 0],
        SNOW,
        { of: 'snow' },
    );
}

function putGrass(kit: Kit, colors: LawnColors): void {
    const [wide, deep, across, down] = [6400, 2700, 100, 54];
    const land = later(() => {
        const flat = shape('sheet', wide, deep, across, down).positions;
        const positions = new Float32Array(flat.length);
        for (let index = 0; index < positions.length; index += 3) {
            const x = flat[index];
            const z = -flat[index + 1] - 700;
            positions[index] = x;
            positions[index + 1] = groundAt(x, z);
            positions[index + 2] = z;
        }
        return { positions, normals: positions.map((_, index) => (index % 3 === 1 ? 1 : 0)) };
    });
    const green = lit(
        mixed(toneOf(colors.groundNear), toneOf(colors.groundFar), 0.35),
        (colors.rests ? RESTING : GROWING).ground,
    );
    kit.put(land, [0, 0, 0], green, { of: 'lawn' });
    for (let x = -20 * STRIPE.wide; colors.mown && x < 1500; x += STRIPE.wide) {
        if (isLighter(x)) {
            const along = Array.from({ length: 24 }, (_, index) => -980 + index * 62);
            const stripe = net([x, x + STRIPE.wide / 2, x + STRIPE.wide], along, (at, z) => [
                at,
                groundAt(at, z) + 0.5,
                z,
            ]);
            kit.put(stripe, [0, 0, 0], times(green, 1 + STRIPE.lighter), { of: 'lawn' });
        }
    }
}

/** The ground itself, green or under snow, and the hills in the distance. */
export const groundPart = partOf(
    'ground',
    function* putGround(
        kit: Kit,
        eye: Eye,
        grounds: Surface,
        snow: boolean,
        colors: LawnColors & Pick<Colors, 'hillFar' | 'hillNear'>,
        floors: Taken,
    ) {
        if (snow) {
            putSnow(kit, grounds, floors);
        } else {
            putGrass(kit, colors);
        }
        yield;
        // Two chains of hills, each a row of long backs.
        for (const [depth, high, length, color] of [
            [-3300, 148, 460, colors.hillFar],
            [-1900, 112, 600, colors.hillNear],
        ] as const) {
            for (let x = -1900; x < 2400; x += length * 0.62) {
                const seen = behind(eye, x + kit.between(-40, 40), depth, 1);
                const back = high * (grounds.hills ?? 1) * kit.between(0.82, 1.24);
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

/** The two trees beside the house: where each is seen, its height there and its depth; and that behind what lies there. */
const TREES = [
    [-438, 318, -40, -230],
    [500, 300, -90, -250],
] as const;

/** Where a tree stands: further back where something lies before it, and seen in the same place. */
function treeAt(eye: Eye, [seenX, whole, depth, further]: (typeof TREES)[number], growth: number, taken: Taken): Three {
    const seenHeight = whole * growth;
    const near = behind(eye, seenX, depth, seenHeight);
    const isFree = !taken.some(([left, right]) => near.x > left - 60 && near.x < right + 60);
    const { x, height } = isFree ? near : behind(eye, seenX, further, seenHeight);
    return [x, height, isFree ? depth : further];
}

/** Trees and firs. */
export const treesPart = partOf(
    'trees',
    function* putTrees(kit: Kit, eye: Eye, growth: number, look: TreeLook, taken: Taken) {
        for (const tree of TREES) {
            const [x, height, depth] = treeAt(eye, tree, growth, taken);
            putTree(kit, [x, groundAt(x, depth), depth], height, look);
            yield;
        }
        const all: Iterable<Leaf>[] = [];
        for (const [seenX, seenHeight, depth] of FIRS) {
            const { x, height } = behind(eye, seenX, depth, seenHeight * growth);
            all.push(putFir(kit, [x, groundAt(x, depth) - 4, depth], height, NEEDLES, look.trunk, look.snow));
            yield;
        }
        kit.leaves('leaf', together(all));
    },
);

/** Where the two trees beside the house stand. */
export const treeFeet = (eye: Eye, { growth }: Grounds, taken: Taken): readonly (readonly [x: number, z: number])[] =>
    TREES.map(tree => {
        const [x, , depth] = treeAt(eye, tree, growth, taken);
        return [x, depth];
    });

/**
 * Whether something else than grass is at a point of the ground: the house, the path, the drive.
 *
 * @param grounds - The land.
 * @param x - Where.
 * @param z - Where.
 * @returns Whether it is.
 */
export const isPaved = (grounds: Surface, x: number, z: number): boolean =>
    grounds.footprint.some(([left, right, front]) => x > left && x < right && z < front) ||
    (!!grounds.drive && x > grounds.drive.left && x < grounds.drive.right && z < 700) ||
    (grounds.door !== undefined && Math.abs(x - pathAt(grounds.door, z)) < 40 && z > 40);

/**
 * The blades of the lawn: denser towards the eye, where a blade is seen.
 *
 * @yields {Leaf} One after the other.
 */
function* bladesOf(
    kit: Kit,
    grounds: Surface,
    greens: readonly Tone[],
    taken: Taken,
    lightness: (x: number) => number,
): Iterable<Leaf> {
    for (let blades = 0; blades < 52000;) {
        const x = kit.between(-1250, 1400);
        const z = 520 - kit.random() ** 1.5 * 1050;
        if (!isPaved(grounds, x, z) && !isTaken(taken, x, z)) {
            blades++;
            yield {
                at: [x, groundAt(x, z), z],
                facing: [0, 1, 0],
                size: kit.between(3.4, 7),
                tone: times(kit.one(greens), kit.between(0.92, 1.08) * lightness(x)),
            };
        }
    }
}

/** The path and the drive. */
export const pathPart = partOf(
    'path',
    function* putPath(kit: Kit, { door, drive }: Pick<Grounds, 'drive'> & { readonly door: number }) {
        const stone = { of: 'plaster', soft: 2.2 } as const;
        for (let z = 74; z < 620; z += 31) {
            for (const side of [-1, 1]) {
                kit.box(
                    [36, 5, 27],
                    [pathAt(door, z) + side * 19 + kit.between(-2, 2), 1.4, z + kit.between(-2, 2)],
                    kit.varied('#cbc2b2', 0.07),
                    { ...stone, turn: [0, kit.between(-0.05, 0.05), 0] },
                );
            }
        }
        yield;
        for (let z = -20; drive && z < 620; z += 29) {
            for (let column = 0; column < 4; column++) {
                kit.box([24.6, 5, 27.6], [drive.left + 14 + column * 25.4, 1, z], kit.varied('#b7b3ac', 0.05), stone);
            }
        }
    },
);

/** The blades of the lawn. */
export const lawnPart = partOf('lawn', function* putLawn(kit: Kit, grounds: Surface, colors: LawnColors, taken: Taken) {
    const greens = [0, 0.3, 0.6].map(share =>
        lit(
            mixed(toneOf(colors.groundNear), toneOf(colors.groundFar), share),
            (colors.rests ? RESTING : GROWING).blade,
        ),
    );
    if (colors.rests) {
        greens.push(mixed(greens[1], FROST, 0.3), mixed(greens[2], FROST, 0.55));
    }
    yield;
    kit.leaves('blade', bladesOf(kit, grounds, greens, taken, colors.mown ? mownAt : () => 1));
});

/** Box: it is green the whole year. */
const BOX = ['#4b8739', '#6aa84f', '#86bf66'] as const;

/**
 * Leaves of which those that look up lie under the snow.
 *
 * @yields {Leaf} One after the other.
 */
function* whitened(kit: Kit, leaves: Iterable<Leaf>, above: (share: number) => number): Iterable<Leaf> {
    const white = toneOf(SNOW);
    for (const leaf of leaves) {
        yield leaf.at[1] > above(kit.between(0.55, 0.95)) ? { ...leaf, tone: white } : leaf;
    }
}

/** Low shrubs; what looks up lies under the snow. */
export const shrubsPart = partOf(
    'shrubs',
    function* putShrubs(kit: Kit, shrubs: Grounds['shrubs'], snow: boolean, taken: Taken) {
        for (const [x, radius, z] of shrubs.filter(([at, , depth]) => !isTaken(taken, at, depth))) {
            kit.ball(radius * 0.8, [x, radius * 0.7, z], BOX[0]);
            const leaves = foliage(kit, [x, radius * 0.75, z], radius, { count: 260, size: 5.4, colors: BOX });
            kit.leaves('leaf', snow ? whitened(kit, leaves, share => radius * share) : leaves);
            if (snow) {
                kit.ball(radius, [x, radius * 1.12, z], SNOW, { of: 'snow', sides: 20, stretch: [0.98, 0.62, 0.98] });
            }
            yield;
        }
    },
);
