/**
 * The flower box under the window of a room, as the drawing has it (`FlowerBox`): tulips in spring, red flowers in summer,
 * heather and pumpkins in autumn.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/flowerBox
 */
import { TULIPS } from '../../../drawing/plants';
import type { Season } from '../../../season';
import { ROOM_NEARER } from '../../roomInSpace';
import { foliage, together } from '../kit/growth';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { toneOf } from '../kit/tones';
import { partOf } from '../scenes/scene';
import { putNear } from './nearWindow';
import { putPumpkin, tulip } from './season';

/** The box in units of the drawing: its edges, how high it is, and the depth of its middle. */
const BOX = { left: 4, right: 88, foot: -21.5, top: -9.6, depth: 14.5, deep: 13, color: '#8a5a3c' } as const;

/** The same in units of the scene. */
const near = (x: number, y: number, z: number): Three => [x * ROOM_NEARER, y * ROOM_NEARER, z * ROOM_NEARER];

/** Where the plants stand: as many as in the drawing, in two rows. */
const FEET = Array.from({ length: 10 }, (_, index) => [10 + index * 8, index % 2 ? 2.6 : -2.2] as const);

const SOIL = BOX.top - 1.6;

const GREENS = ['#4f8f3f', '#5c9a45', '#427a35', '#6fae55'] as const;

/**
 * A flower that looks towards the eye; its petals are the leaves of the kit.
 *
 * @yields {Leaf} One after the other.
 */
function* blossom(kit: Kit, at: Three, size: number, color: string): Iterable<Leaf> {
    const [x, y, z] = at;
    for (let petal = 0; petal < 9; petal++) {
        const way = (petal / 9) * Math.PI * 2 + kit.random();
        const out = petal < 5 ? size * 0.5 : size * 0.24;
        yield {
            at: [x + Math.cos(way) * out, y + Math.sin(way) * out, z + (petal < 5 ? 0 : size * 0.25)],
            facing: [Math.cos(way) * 0.5, Math.sin(way) * 0.5 + 0.25, 1],
            size: size * 0.95,
            tone: kit.varied(color, 0.14),
        };
    }
}

/** What grows in it. */
const PLANTS: Readonly<Record<Exclude<Season, 'winter'>, (kit: Kit) => Iterable<Leaf>>> = {
    spring: kit =>
        together(
            FEET.map(([x, z], index) =>
                tulip(kit, near(x, SOIL, BOX.depth + z), (15 + (index % 3) * 2.5) * ROOM_NEARER, TULIPS[index % 3]),
            ),
        ),
    summer: kit =>
        together(
            FEET.flatMap(([x, z], index) => {
                const y = SOIL + 5.4 + (index % 2) * 1.4;
                const at = near(x, y, BOX.depth + z);
                const flowers = Array.from({ length: 5 }, (_, one) => {
                    const way = one * 2.3 + index;
                    return blossom(
                        kit,
                        near(
                            x + Math.cos(way) * 3.9,
                            y + 1.6 + Math.sin(way) * 3.4 + kit.between(0, 2),
                            BOX.depth + z + 4.6,
                        ),
                        kit.between(5.4, 7.2),
                        '#e2414f',
                    );
                });
                return [
                    foliage(kit, at, 6 * ROOM_NEARER, { count: 110, size: 8.6, colors: GREENS }),
                    // Some hangs over the rim.
                    foliage(kit, near(x + 2, SOIL + 0.4, BOX.depth + 6.4), 3.6 * ROOM_NEARER, {
                        count: 30,
                        size: 7.4,
                        colors: GREENS,
                    }),
                    ...flowers,
                ];
            }),
        ),
    autumn: kit =>
        together(
            FEET.map(([x, z], index) => {
                const color = index % 2 ? '#a3527f' : '#7d4a8c';
                return heather(kit, [x, SOIL, BOX.depth + z], color);
            }),
        ),
};

/**
 * A tuft of heather: stems that part, green below and in flower above.
 *
 * @yields {Leaf} One after the other.
 */
function* heather(kit: Kit, [x, y, z]: Three, color: string): Iterable<Leaf> {
    const green = toneOf('#59713f');
    for (let stem = 0; stem < 15; stem++) {
        const way = kit.random() * Math.PI * 2;
        const lean = kit.between(0, 4.6);
        const high = kit.between(9, 13.5);
        for (let bell = 0; bell < 13; bell++) {
            const share = (bell + 1) / 13;
            yield {
                at: near(
                    x + Math.cos(way) * lean * share + kit.between(-0.4, 0.4),
                    y + high * share,
                    z + Math.sin(way) * lean * share * 0.7 + kit.between(-0.4, 0.4),
                ),
                facing: [kit.between(-1, 1), kit.between(0, 1), 1],
                size: kit.between(3.6, 5.4),
                tone: share < 0.4 ? green : kit.varied(color, 0.2),
            };
        }
    }
}

/** The box with the plants of a season. */
export const flowerBoxPart = partOf('flowerBox', function* putFlowerBox(kit: Kit, season: Exclude<Season, 'winter'>) {
    const { left, right, foot, top, depth, deep, color } = BOX;
    const [wide, high, middle] = [right - left, top - foot, (left + right) / 2];
    const boards = { of: 'boards', soft: 0.5 } as const;
    putNear(kit, () => {
        // Two boards before, the sides, and the rim that covers their ends.
        for (const row of [0, 1]) {
            kit.box(
                [wide - 2.4, high / 2 - 0.3, 1.5],
                [middle, foot + (row + 0.5) * (high / 2), depth + deep / 2 - 0.8],
                kit.varied(color, 0.07),
                boards,
            );
        }
        for (const x of [left + 1, right - 1]) {
            kit.box([1.6, high, deep - 1], [x, (foot + top) / 2, depth], color, boards);
            kit.box([3, high + 0.4, 1], [x, (foot + top) / 2, depth + deep / 2 + 0.3], kit.varied(color, 0.05), {
                ...boards,
                of: 'wood',
            });
        }
        kit.box([wide, 1.5, 2.6], [middle, top + 0.2, depth + deep / 2 - 0.5], '#9c6a48', boards);
        kit.box([wide - 3, 1, deep - 2], [middle, SOIL - 0.5, depth], '#4a3527');
        kit.box([wide, 1.4, deep], [middle, foot, depth], color, boards);
        // What it stands on.
        for (const x of [left + 14, right - 14]) {
            kit.box([1.4, 1.4, 20], [x, foot - 1.2, 9], '#39424f', { of: 'satin', soft: 0.3 });
            kit.box([1.4, 9, 1], [x, foot - 5, 1.6], '#39424f', { of: 'satin', soft: 0.3 });
        }
    });
    yield;
    kit.leaves('leaf', PLANTS[season](kit));
    if (season === 'autumn') {
        putPumpkin(kit, near(22, SOIL + 0.4, depth + 3.4), 4.6 * ROOM_NEARER);
        putPumpkin(kit, near(70, SOIL + 0.4, depth + 3.4), 3.9 * ROOM_NEARER);
    }
    yield;
});
