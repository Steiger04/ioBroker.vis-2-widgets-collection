/**
 * A raised bed and what grows in it, as the drawing has it (`RaisedBed`, `BedPlants`): seedlings in spring, tomatoes,
 * salad or flowers in summer and in autumn, bare soil in winter; and the sprinkler that stands before it.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/raisedBed
 * @remarks
 * A dry bed is told from the others by all there is of it: its soil is pale and cracked and what grows in it hangs.
 */
import type { Season } from '../../../season';
import type { GardenGround, Spray } from '../../outdoorsInSpace';
import { foliage, together } from '../kit/growth';
import { shape } from '../kit/shapes';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { mixed, times, toneOf } from '../kit/tones';
import { onWay, putLine } from '../kit/ways';
import type { Steps } from '../../studio/pictureOrder';
import { partOf } from '../scenes/scene';

const BOX = { side: '#a87650', edge: '#c39463', post: '#8a6040', soil: '#4a3223', board: 2.6 } as const;

/** Dry soil: the clods it has broken into, and the dark of the cracks between them. */
const DRY = { clods: ['#ecd0a0', '#e0c08d', '#d8b37e'], crack: '#5e4327' } as const;

/** What has withered. */
const WITHERED = ['#b1a65d', '#9a9550', '#a58a4a', '#c0b070'] as const;

/** The tomatoes: where each stands, in shares of the bed from its middle, and how high it is. */
const TOMATOES = [
    [-0.33, 0.14, 52],
    [0.01, 0.1, 61],
    [0.34, 0.16, 55],
    [-0.17, -0.24, 48],
    [0.18, -0.26, 50],
] as const;

const TOMATO_GREENS = ['#4c9440', '#68b155', '#5aa24a', '#7cc05f'] as const;

/** How ripe the tomatoes are; without a season there are none. */
const FRUITS: Readonly<Partial<Record<Season, { colors: readonly string[]; size: number }>>> = {
    summer: { colors: ['#e2412f', '#e2412f', '#ee8a2c', '#9fb84a'], size: 3.9 },
    autumn: { colors: ['#d9351f', '#d9351f', '#e2412f'], size: 4.5 },
};

/** Puts a tomato at its stake and gives back its leaves. */
function putTomato(kit: Kit, [x, y, z]: Three, high: number, season: Season | undefined): Iterable<Leaf> {
    kit.rod([1.1, 1.2], high + 9, [x + 3, y + (high + 9) / 2, z - 2], '#b98a5c', { of: 'wood', sides: 7 });
    const stem = [0, 0.3, 0.65, 1].map((share): Three => [
        x + Math.sin(share * 5 + x) * 2,
        y + high * share,
        z + Math.cos(share * 4 + x) * 1.5,
    ]);
    putLine(kit, stem, 1, '#4a8a3a', { sides: 6 });
    const fruits = season && FRUITS[season];
    const boughs: Iterable<Leaf>[] = [];
    for (let bough = 0; bough < 9; bough++) {
        const share = 0.18 + (bough / 9) * 0.82;
        const way = bough * 2.4 + x;
        const out = 9.5 * (1.15 - share * 0.55);
        const [sx, sy, sz] = onWay(stem[0], stem[3], share);
        const end: Three = [sx + Math.cos(way) * out, sy + 1, sz + Math.sin(way) * out];
        kit.rod([0.4, 0.6], out, onWay([sx, sy, sz], end, 0.5), '#4a8a3a', {
            sides: 4,
            turn: [0, -way, Math.PI / 2],
        });
        boughs.push(foliage(kit, end, 7.4 * (1.12 - share * 0.4), { count: 24, size: 4.6, colors: TOMATO_GREENS }));
        if (fruits && bough % 2 === 0 && bough < 8) {
            // Where the eye sees them: before the leaves.
            for (const side of bough % 4 ? [-1, 1] : [1]) {
                const size = fruits.size * kit.between(0.82, 1.1);
                kit.ball(
                    size,
                    [x + side * kit.between(5, 10), sy - 3 + kit.between(-3, 3), z + kit.between(8, 11.5)],
                    kit.varied(kit.one(fruits.colors), 0.06),
                    { of: 'satin', sides: 12, stretch: [1, 0.9, 1] },
                );
            }
        }
    }
    return together(boughs);
}

/** Puts a tomato that wants water: its stem hangs from the stake, its leaves from the stem. */
function putWitheredTomato(kit: Kit, [x, y, z]: Three, high: number): Iterable<Leaf> {
    kit.rod([1.1, 1.2], high + 9, [x + 3, y + (high + 9) / 2, z - 2], '#b98a5c', { of: 'wood', sides: 7 });
    const top = y + high * 0.84;
    const stem: Three[] = [
        [x, y, z],
        [x - 1, y + high * 0.45, z],
        [x + 1, top, z],
        [x + 7, top + 2, z + 3],
        [x + 13, top - 6, z + 6],
    ];
    putLine(kit, stem, 1, '#8d8544', { sides: 6 });
    const boughs: Iterable<Leaf>[] = [];
    for (let bough = 0; bough < 7; bough++) {
        const share = 0.3 + (bough / 7) * 0.68;
        const way = bough * 2.4 + x;
        const from = onWay(stem[0], stem[2], share);
        const end: Three = [from[0] + Math.cos(way) * 8, from[1] - 9, from[2] + Math.sin(way) * 8];
        putLine(kit, [from, onWay([from[0], from[1] + 5, from[2]], end, 0.55), end], 0.5, '#8d8544', { sides: 4 });
        boughs.push(foliage(kit, end, 4.6, { count: 9, size: 5.4, colors: WITHERED, flat: 1.5 }));
    }
    return together(boughs);
}

/** The heads of salad: where each stands, in shares of the bed from its middle, and how large it is. */
const HEADS = [
    [-0.37, 0.16, 11.5],
    [-0.13, 0.2, 12.5],
    [0.12, 0.16, 11.5],
    [0.36, 0.2, 12.5],
    [-0.25, -0.24, 11],
    [0, -0.26, 11.5],
    [0.25, -0.24, 11],
] as const;

/**
 * The leaves of a head in rings, from the outer ones to the heart: how far out, how high, how large, their green, how
 * many there are, and how far each lies open.
 */
const RINGS = [
    [1, 0.16, 11.5, '#4f9a45', 9, 1.5],
    [0.8, 0.42, 11.5, '#66b04f', 9, 0.95],
    [0.55, 0.66, 10, '#86cc62', 7, 0.5],
    [0.26, 0.82, 8, '#bfe88f', 5, 0.15],
] as const;

/** Puts a head of salad and gives back its leaves; one that wants water lies flat. */
function putHead(kit: Kit, [x, y, z]: Three, radius: number, isWithered: boolean): Leaf[] {
    if (isWithered) {
        return Array.from({ length: 15 }, (): Leaf => {
            const way = kit.random() * Math.PI * 2;
            const out = radius * kit.between(0.1, 0.8);
            return {
                at: [x + Math.cos(way) * out, y + kit.between(1, 4), z + Math.sin(way) * out],
                facing: [Math.cos(way) * 0.4, 1, Math.sin(way) * 0.4 + 0.2],
                size: kit.between(5, 8),
                tone: times(kit.varied(kit.one(WITHERED), 0.16), 0.72),
            };
        });
    }
    kit.ball(radius * 0.5, [x, y + radius * 0.36, z], '#4b8c3c', { sides: 14 });
    return RINGS.flatMap(([out, up, size, green, count, open]) =>
        Array.from({ length: count * 2 }, (_, index): Leaf => {
            const way = (index / count) * Math.PI + kit.between(-0.16, 0.16);
            const far = radius * out * kit.between(0.86, 1.04);
            return {
                at: [x + Math.cos(way) * far, y + radius * up * kit.between(0.9, 1.1) + 1.5, z + Math.sin(way) * far],
                facing: [Math.cos(way), open + kit.between(-0.25, 0.25), Math.sin(way)],
                size: size * kit.between(0.86, 1.1),
                tone: kit.varied(green, 0.12),
            };
        }),
    );
}

/** The flowers: where each stands, in shares of the bed from its middle, how high it is and its colour. */
const FLOWERS = [
    [-0.4, 0.14, 33, '#f2c230'],
    [-0.2, 0.2, 40, '#e2557a'],
    [0, 0.12, 36, '#ffffff'],
    [0.2, 0.2, 42, '#f2c230'],
    [0.4, 0.14, 34, '#e2557a'],
    [-0.3, -0.24, 45, '#ffffff'],
    [-0.09, -0.28, 48, '#f2c230'],
    [0.11, -0.24, 45, '#e2557a'],
    [0.31, -0.28, 47, '#ffffff'],
] as const;

/** How many petals a flower has. */
const PETALS = 8;

/** Puts a flower and gives back the leaves of its stem; one that wants water hangs its head. */
function putFlower(kit: Kit, [x, y, z]: Three, high: number, color: string, isWithered: boolean): Leaf[] {
    const green = isWithered ? '#9a9550' : '#4c9440';
    const top = y + high * (isWithered ? 0.72 : 1);
    const bow: Three[] = isWithered
        ? [
              [x + 4, top + 3, z + 2],
              [x + 9, top - 2, z + 4],
              [x + 11, top - 9, z + 5],
          ]
        : [[x, top, z]];
    putLine(kit, [[x, y, z], [x + 1, y + high * 0.4, z], ...bow], 0.95, green, { sides: 6 });
    if (isWithered) {
        const head: Three = [x + 11, top - 11, z + 5.4];
        kit.ball(3.1, head, '#6f4a22', { sides: 10 });
        // What is left of its petals hangs.
        const faded = mixed(toneOf(color), toneOf('#a8834a'), 0.62);
        for (let petal = 0; petal < 6; petal++) {
            const way = (petal / 6) * Math.PI * 2;
            kit.ball(1, [head[0] + Math.cos(way) * 2.8, head[1] - 4.4, head[2] + Math.sin(way) * 2.8], faded, {
                sides: 8,
                stretch: [1.5, 4.4, 1.5],
                turn: [Math.sin(way) * 0.35, 0, -Math.cos(way) * 0.35],
            });
        }
    } else {
        // It looks up to the light and towards the eye.
        kit.moved([x, top, z + 1], [-0.42, kit.between(-0.3, 0.3), kit.random() * 0.8], () => {
            for (let petal = 0; petal < PETALS; petal++) {
                const way = (petal / PETALS) * Math.PI * 2;
                kit.ball(1, [Math.cos(way) * 5.4, Math.sin(way) * 5.4, 0], kit.varied(color, 0.05), {
                    sides: 10,
                    stretch: [4.3, 2.5, 1.3],
                    turn: [0, 0, way],
                });
            }
            kit.ball(3.1, [0, 0, 0.9], '#7a4a1c', { sides: 12, stretch: [1, 1, 0.7] });
        });
    }
    return Array.from({ length: isWithered ? 5 : 9 }, (_, index): Leaf => {
        const way = index * 2.4 + x;
        const share = 0.12 + (index / 9) * 0.55;
        return {
            at: [x + Math.cos(way) * 4.4, y + high * share - (isWithered ? 2 : 0), z + Math.sin(way) * 4.4],
            facing: [Math.cos(way) * 0.5, isWithered ? 0.1 : 0.7, Math.sin(way) * 0.5 + 0.5],
            size: kit.between(5, 7.4),
            long: 1.5,
            tone: kit.varied(isWithered ? kit.one(WITHERED) : kit.one(TOMATO_GREENS), 0.1),
        };
    });
}

/**
 * Puts what grows in a bed, by its number: tomatoes, salad or flowers.
 *
 * @yields {void} After every step.
 */
function* putPlants(
    kit: Kit,
    { at: [x, z], width, deep }: GardenGround['bed'],
    soil: number,
    { season, plant, dry, grown }: Pick<BedLook, 'season' | 'plant' | 'dry' | 'grown'>,
): Steps<void> {
    const at = (across: number, back: number): Three => [x + across * width, soil, z + back * deep];
    switch (plant) {
        case 0:
            for (const [across, back, most] of TOMATOES) {
                const foot = at(across, back);
                const height = most * grown;
                kit.leaves('leaf', dry ? putWitheredTomato(kit, foot, height) : putTomato(kit, foot, height, season));
                yield;
            }
            break;
        case 1:
            kit.leaves(
                'leaf',
                HEADS.flatMap(([across, back, radius]) => putHead(kit, at(across, back), radius, dry)),
            );
            break;
        case 2:
            kit.leaves(
                'leaf',
                FLOWERS.flatMap(([across, back, high, color]) =>
                    putFlower(kit, at(across, back), high * grown, color, dry),
                ),
            );
    }
    yield;
}

/** Puts dry soil: plates of it, each a little askew, and the cracks between them. */
function putDrySoil(kit: Kit, { at: [x, z], width, deep }: GardenGround['bed'], soil: number): void {
    kit.put(shape('sheet', width - 5, deep - 5, 1, 1), [x, soil + 0.4, z], DRY.crack, {
        turn: [-Math.PI / 2, 0, 0],
    });
    const rows = 4;
    const long = (deep - 6) / rows;
    for (let row = 0; row < rows; row++) {
        // Every row is broken elsewhere.
        for (let from = -width / 2 + 3; from < width / 2 - 4;) {
            const wide = Math.min(kit.between(9, 19), width / 2 - 3 - from);
            kit.box(
                [wide - 2.6, 3.4, long - 2.6],
                [x + from + wide / 2, soil + kit.between(-0.5, 0.5), z - deep / 2 + 3 + long * (row + 0.5)],
                kit.varied(kit.one(DRY.clods), 0.07),
                {
                    of: 'plaster',
                    soft: 1.1,
                    turn: [kit.between(-0.07, 0.07), kit.between(-0.16, 0.16), kit.between(-0.05, 0.05)],
                },
            );
            from += wide;
        }
    }
}

/** Puts a row of seedlings and gives back their leaves; those that want water lie over. */
function putSeedlings(kit: Kit, [x, y, z]: Three, width: number, dry: boolean): Leaf[] {
    const leaves: Leaf[] = [];
    for (let one = 0; one < 9; one++) {
        const at = x - width / 2 + ((one + 0.5) / 9) * width + kit.between(-1.5, 1.5);
        const high = kit.between(7, 11);
        if (dry) {
            const head: Three = [at + 6, y + high * 0.5, z + 1];
            putLine(kit, [[at, y, z], [at + 2, y + high * 0.8, z], head], 0.75, '#a08b45', { sides: 5 });
            for (let leaf = 0; leaf < 4; leaf++) {
                leaves.push({
                    at: [head[0] + leaf - 1.5, head[1] - 2.5, head[2] + (leaf % 2) * 2],
                    facing: [kit.between(-0.5, 0.5), 0.2, 1],
                    size: kit.between(4, 5.4),
                    long: 1.3,
                    tone: times(kit.varied(kit.one(WITHERED), 0.12), 0.85),
                });
            }
            continue;
        }
        kit.rod([0.6, 0.8], high, [at, y + high / 2, z], '#5aa648', { sides: 5 });
        for (let leaf = 0; leaf < 5; leaf++) {
            const way = leaf * 1.26 + at;
            leaves.push({
                at: [at + Math.cos(way) * 3, y + high * (0.75 + 0.1 * (leaf % 3)), z + Math.sin(way) * 3],
                facing: [Math.cos(way) * 0.5, 0.8, Math.sin(way) * 0.5 + 0.4],
                size: kit.between(4.4, 6),
                tone: kit.varied('#83cc68', 0.1),
            });
        }
    }
    return leaves;
}

/** What a bed shows. */
export interface BedLook {
    /** None without a location: then it is in leaf. */
    readonly season?: Season;
    readonly snow: boolean;
    /** What grows in it: tomatoes, salad or flowers. */
    readonly plant: 0 | 1 | 2;
    /** Whether its soil is dry. */
    readonly dry: boolean;
    /** How high its tomatoes and flowers have grown, in shares of what they can. */
    readonly grown: number;
}

/** The bed. */
export const raisedBedPart = partOf(
    'gardenBed',
    function* putBed(kit: Kit, bed: GardenGround['bed'], { season, snow, plant, dry, grown }: BedLook) {
        const {
            at: [x, z],
            width,
            deep,
            high,
        } = bed;
        const wood = { of: 'wood', soft: 0.7 } as const;
        const { board } = BOX;
        const rows = 3;
        const row = high / rows;
        for (let nth = 0; nth < rows; nth++) {
            const y = row * (nth + 0.5);
            for (const side of [-1, 1]) {
                kit.box(
                    [width, row - 0.7, board],
                    [x, y, z + (side * (deep - board)) / 2],
                    kit.varied(BOX.side, 0.1),
                    wood,
                );
                kit.box(
                    [board, row - 0.7, deep],
                    [x + (side * (width - board)) / 2, y, z],
                    kit.varied(BOX.side, 0.1),
                    wood,
                );
            }
        }
        for (const across of [-1, 0, 1]) {
            kit.box([4.4, high + 1, 1.6], [x + across * (width / 2 - 3), high / 2, z + deep / 2 + 0.6], BOX.post, wood);
        }
        for (const side of [-1, 1]) {
            kit.box([width + 5, 2, 5.4], [x, high + 0.8, z + side * (deep / 2 - 1.4)], BOX.edge, wood);
            kit.box([5.4, 2, deep + 2.6], [x + side * (width / 2 - 1.4), high + 0.8, z], BOX.edge, wood);
        }
        const soil = high - 2.4;
        if (dry) {
            putDrySoil(kit, bed, soil);
        } else {
            kit.box([width - 4, 3, deep - 4], [x, soil - 1.5, z], BOX.soil, { of: 'plaster', soft: 0 });
            for (let clod = 0; clod < 130; clod++) {
                const size = kit.between(1.4, 3.2);
                kit.ball(
                    size,
                    [x + kit.between(-0.47, 0.47) * width, soil, z + kit.between(-0.43, 0.43) * deep],
                    kit.varied(BOX.soil, 0.22),
                    { sides: 6, stretch: [1.2, 0.7, 1] },
                );
            }
        }
        yield;
        if (season === 'spring') {
            kit.leaves(
                'leaf',
                [-0.22, 0.2].flatMap(row => putSeedlings(kit, [x, soil, z + row * deep], width - 10, dry)),
            );
        } else if (season !== 'winter') {
            yield* putPlants(kit, bed, soil, { season, plant, dry, grown });
        }
        if (snow) {
            kit.put(blanket([width + 6, deep + 6, 11], 2.4, 4.1), [x, high - 0.4, z], SNOW, { of: 'snow' });
        }
    },
);

/** The sprinkler: a stake with a head of brass, and its hose where that is told. Its water is not here: it moves. */
export const sprinklerPart = partOf(
    'gardenSprinkler',
    function* putSprinkler(kit: Kit, { at: [x, z], head }: Pick<Spray, 'at' | 'head'>, hasHose: boolean) {
        const metal = { of: 'metal', sides: 12 } as const;
        kit.rod([1.3, 1.5], head, [x, head / 2, z], '#2b3547', metal);
        kit.rod([3.4, 2.4], 4, [x, head - 1, z], '#c8a24a', metal);
        kit.ball(2.6, [x, head + 1.6, z], '#dfbd62', { of: 'metal', sides: 12 });
        for (const side of [-1, 1]) {
            kit.rod([0.8, 1.1], 7, [x + side * 3.4, head + 1.8, z], '#c8a24a', {
                ...metal,
                turn: [0, 0, -side * 1.05],
            });
        }
        if (!hasHose) {
            yield;
            return;
        }
        // The hose that brings the water.
        const hose = Array.from({ length: 14 }, (_, index): Three => {
            const share = index / 13;
            return [x + share * 46, 1.6, z + 7 + Math.sin(share * 6.5) * 4.5];
        });
        putLine(kit, hose, 1.2, times(toneOf('#3f8a5a'), 1), { of: 'satin', sides: 6 });
        yield;
    },
);
