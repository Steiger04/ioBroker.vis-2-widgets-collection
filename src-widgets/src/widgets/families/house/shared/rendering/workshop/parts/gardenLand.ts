/**
 * What stands in the garden behind the house whatever the devices say: its trees and firs, the stepping stones, and the
 * deck before the door.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/gardenLand
 */
import { GARDEN_FIRS, GARDEN_TREES, STONES } from '../../../drawing/gardenPlan';
import { GARDEN_EYE, standAt } from '../../gardenInSpace';
import { putFir, together } from '../kit/growth';
import type { Kit, Leaf } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { putTree, type TreeLook } from '../kit/trees';
import { partOf } from '../scenes/scene';
import { groundAt, type Taken } from './land';

/** The needles of the firs. */
const NEEDLES = ['#4a7c4c', '#598c56', '#6b9d60', '#416f45'] as const;

/** How high the firs are against those of the drawing: they stand further back, in the haze. */
const FIRS = { high: 0.82, nearest: -640, deep: 330 } as const;

/** The firs at the end of the land, which lies so much lower than the floor of the picture. */
export const firsBehindPart = partOf(
    'gardenFirs',
    function* putFirs(kit: Kit, low: number, { trunk, snow }: Pick<TreeLook, 'trunk' | 'snow'>) {
        const { x: middle, up, away } = GARDEN_EYE;
        const all: Iterable<Leaf>[] = [];
        for (const [index, [seenX, seenY, seenHigh]] of GARDEN_FIRS.entries()) {
            const depth = FIRS.nearest - ((index * 0.38) % 1) * FIRS.deep;
            const further = (away - depth) / away;
            const x = middle + (seenX - middle) * further;
            const foot = groundAt(x, depth) - low - 4;
            const top = up - (up + seenY - seenHigh * FIRS.high) * further;
            all.push(putFir(kit, [x, foot, depth], top - foot, NEEDLES, trunk, snow));
            yield;
        }
        kit.leaves('leaf', together(all));
    },
);

/** The two trees. */
export const gardenTreesPart = partOf('gardenTrees', function* putTrees(kit: Kit, look: TreeLook) {
    for (const { x, y, h } of Object.values(GARDEN_TREES)) {
        const { at, size } = standAt([x, y]);
        putTree(kit, at, h * size, look);
        yield;
    }
});

/** The stepping stones: where each lies, and how far it reaches. */
const stones = STONES.map(([x, y, wide]) => {
    const { at, size } = standAt([x, y]);
    return { at, wide: wide * size };
});

/** The ground they take: no blade grows through them. */
export const underStones: Taken = stones.map(({ at: [x, , z], wide }) => [
    x - wide * 0.84,
    x + wide * 0.84,
    z - wide * 0.8,
    z + wide * 0.8,
]);

/** The stepping stones. */
export const steppingStonesPart = partOf('steppingStones', function* putStones(kit: Kit) {
    for (const { at, wide } of stones) {
        kit.rod([wide - 2.5, wide], 5, [at[0], 1.3, at[2]], kit.varied('#cfc7b8', 0.06), {
            of: 'plaster',
            sides: 11,
            turn: [0, kit.random() * 3, 0],
            stretch: [1, 1, 0.94],
        });
        yield;
    }
});

const WOOD = { deck: '#bd8f62', edge: '#96693f' } as const;

/** What a deck covers. */
export interface Deck {
    readonly left: number;
    readonly right: number;
    readonly back: number;
    readonly front: number;
    /** How high its boards lie, and how wide one is. */
    readonly high: number;
    readonly board: number;
}

/** The deck before the door, as far as the terrace beside it. */
export const deckPart = partOf('gardenDeck', function* putDeck(kit: Kit, deck: Deck, snow: boolean) {
    const { left, right, back, front, high, board } = deck;
    const [wide, middle] = [right - left, (left + right) / 2];
    for (let z = front; z > back; z -= board) {
        const joint = left + kit.between(0.3, 0.7) * wide;
        for (const [from, to] of [
            [left, joint],
            [joint, right],
        ]) {
            kit.box(
                [to - from - 1, 4, board - 2],
                [(from + to) / 2, high - 2, z - board / 2],
                kit.varied(WOOD.deck, 0.11),
                {
                    of: 'wood',
                    soft: 1,
                },
            );
        }
    }
    kit.box([wide - 4, high - 4, 4], [middle, (high - 4) / 2, front - 4], WOOD.edge, { of: 'wood', soft: 1 });
    kit.box([4, high - 4, front - back - 4], [left + 3, (high - 4) / 2, (back + front) / 2], WOOD.edge, {
        of: 'wood',
        soft: 1,
    });
    if (snow) {
        kit.put(blanket([wide, front - back, 9], 2, 0.8), [middle, high - 0.5, (back + front) / 2], SNOW, {
            of: 'snow',
        });
    }
    yield;
});
