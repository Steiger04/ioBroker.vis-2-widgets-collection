/**
 * A raised bed and what grows in it, as the drawing has it (`RaisedBed`): seedlings in spring, tomatoes in summer and in
 * autumn, bare soil in winter; and the sprinkler that stands before it.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/raisedBed
 */
import type { Season } from '../../../season';
import type { GardenGround } from '../../outdoorsInSpace';
import { foliage, together } from '../kit/growth';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import { onWay, putLine } from '../kit/ways';
import { partOf } from '../scenes/scene';

const BOX = { side: '#a87650', edge: '#c39463', post: '#8a6040', soil: '#4a3223', board: 2.6 } as const;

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

/** Puts a row of seedlings and gives back their leaves. */
function putSeedlings(kit: Kit, [x, y, z]: Three, width: number): Leaf[] {
    const leaves: Leaf[] = [];
    for (let one = 0; one < 9; one++) {
        const at = x - width / 2 + ((one + 0.5) / 9) * width + kit.between(-1.5, 1.5);
        const high = kit.between(7, 11);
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

/** The bed. */
export const raisedBedPart = partOf(
    'gardenBed',
    function* putBed(
        kit: Kit,
        { at: [x, z], width, deep, high }: GardenGround['bed'],
        season: Season | undefined,
        snow: boolean,
    ) {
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
        yield;
        if (season === 'spring') {
            kit.leaves(
                'leaf',
                [-0.22, 0.2].flatMap(row => putSeedlings(kit, [x, soil, z + row * deep], width - 10)),
            );
        } else if (season !== 'winter') {
            for (const [across, back, height] of TOMATOES) {
                kit.leaves('leaf', putTomato(kit, [x + across * width, soil, z + back * deep], height, season));
                yield;
            }
        }
        if (snow) {
            kit.put(blanket([width + 6, deep + 6, 11], 2.4, 4.1), [x, high - 0.4, z], SNOW, { of: 'snow' });
        }
    },
);

/** The sprinkler: a stake with a head of brass. Its water is not here: it moves, and the picture does not. */
export const sprinklerPart = partOf(
    'gardenSprinkler',
    function* putSprinkler(kit: Kit, { at: [x, z], head }: GardenGround['sprinkler']) {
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
        // The hose that brings the water.
        const hose = Array.from({ length: 14 }, (_, index): Three => {
            const share = index / 13;
            return [x + share * 46, 1.6, z + 7 + Math.sin(share * 6.5) * 4.5];
        });
        putLine(kit, hose, 1.2, times(toneOf('#3f8a5a'), 1), { of: 'satin', sides: 6 });
        yield;
    },
);
