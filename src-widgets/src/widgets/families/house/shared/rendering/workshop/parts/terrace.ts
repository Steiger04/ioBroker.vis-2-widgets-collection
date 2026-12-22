/**
 * The terrace beside the house, as the drawing has it (`Terrace`): a deck under a pergola with a table, a vine and what
 * the season puts there; its string of lights and its door.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/terrace
 * @remarks
 * It lies to the left of the wall it is told and begins a little before the corner of the house, so it is seen past it.
 */
import { Euler, Matrix4 } from 'three';

import type { Rect } from '../../../drawing/places';
import type { Season } from '../../../season';
import { TERRACE } from '../../outdoorsInSpace';
import { foliage, together } from '../kit/growth';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { toneOf } from '../kit/tones';
import { onWay, putLine, putRod } from '../kit/ways';
import type { Colors } from '../look/colors';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import type { Swag } from './outdoorLights';
import { putFrame, putPane, type Openness } from './sash';
import { putPumpkin, tulip } from './season';

const WOOD = { deck: '#bd8f62', edge: '#96693f', beam: '#a87650', post: '#94683f', dark: '#4b3a2e' } as const;

/** The ground a terrace takes: from its outer edge to the wall. */
export interface TerraceGround {
    readonly left: number;
    readonly wall: number;
}

/** The wall of the house stands a little further out than the drawing has it: by its base. */
const BASE = 11;

/**
 * The ground of a terrace.
 *
 * @param area - What it takes in the drawing.
 * @param area.x - Its left edge.
 * @param area.width - Its width.
 * @returns It.
 */
export const terraceGround = ({ x, width }: Pick<Rect, 'x' | 'width'>): TerraceGround => ({
    left: x,
    wall: x + width - BASE,
});

/** The posts and beams: the depth of the front ones and of those at the back. */
const FRAME = { front: -4, back: -128, thick: 8 } as const;

const { floor, beam: BEAM } = TERRACE;

/** Puts the boards of the deck and the step before them. */
function putDeck(kit: Kit, { left, wall }: TerraceGround): void {
    const wood = { of: 'wood', soft: 0.8 } as const;
    const width = wall - left + 6;
    const middle = (wall + left) / 2 - 3;
    const boards = 11;
    const deep = (TERRACE.front - TERRACE.back) / boards;
    for (let board = 0; board < boards; board++) {
        const z = TERRACE.front - deep * (board + 0.5);
        // Each of two pieces, laid with the joints apart.
        const joint = middle + (board % 2 ? -0.18 : 0.14) * width + kit.between(-6, 6);
        for (const [from, to] of [
            [middle - width / 2, joint],
            [joint, middle + width / 2],
        ]) {
            kit.box(
                [to - from - 0.8, 3, deep - 1.6],
                [(from + to) / 2, floor - 1.5, z],
                kit.varied(WOOD.deck, 0.11),
                wood,
            );
        }
    }
    kit.box([width - 3, floor - 3, 3], [middle, (floor - 3) / 2, TERRACE.front - 3], WOOD.edge, wood);
    for (const x of [middle - width / 2 + 2, middle + width / 2 - 2]) {
        kit.box(
            [3, floor - 3, TERRACE.front - TERRACE.back - 4],
            [x, (floor - 3) / 2, (TERRACE.front + TERRACE.back) / 2],
            WOOD.edge,
            wood,
        );
    }
}

/** Where the rafters lie. */
function raftersOf({ left, wall }: TerraceGround): number[] {
    const count = 7;
    return Array.from({ length: count }, (_, index) => left - 2 + ((wall - left - 8) * index) / (count - 1));
}

/** Puts the pergola: its posts with their braces, its beams, and the rafters over them. */
function putPergola(kit: Kit, ground: TerraceGround): void {
    const { left, wall } = ground;
    const { front, back, thick } = FRAME;
    const wood = { of: 'wood', soft: 0.9 } as const;
    const under = BEAM - 9;
    const x = left + 6;
    for (const z of [front, back]) {
        kit.box([thick, under - floor, thick], [x, (under + floor) / 2, z], WOOD.post, wood);
        kit.box([thick + 3, 5, thick + 3], [x, floor + 2.5, z], WOOD.edge, wood);
        kit.box(
            [wall - left + 14, 9, thick - 1],
            [(wall + left - 14) / 2, BEAM - 4.5, z],
            kit.varied(WOOD.beam, 0.05),
            wood,
        );
        putRod(kit, [x + 2, under - 21, z], [x + 21, under + 1, z], 2.6, WOOD.post, { of: 'wood', sides: 4 });
    }
    for (const rafter of raftersOf(ground)) {
        kit.box([5, 8, front - back + 30], [rafter, BEAM + 4, (front + back) / 2], kit.varied(WOOD.beam, 0.09), wood);
    }
}

const VINE = ['#5f9a47', '#4b8739', '#7fb85f', '#6aa84f'] as const;
const VINE_IN_AUTUMN = ['#c4511f', '#d9772b', '#a33a20', '#e0a03a'] as const;

/**
 * The leaves of the vine along its arms and its stem; under snow those that look up are white.
 *
 * @yields {Leaf} One after the other.
 */
function* vineLeaves(
    kit: Kit,
    arms: readonly (readonly Three[])[],
    stem: readonly Three[],
    colors: readonly string[],
    snow: boolean,
): Iterable<Leaf> {
    const white = toneOf(SNOW);
    function* cover(at: Three, radius: number, count: number): Iterable<Leaf> {
        for (const leaf of foliage(kit, at, radius, { count, size: 6.2, colors, flat: 0.66 })) {
            yield snow && leaf.at[1] > at[1] + radius * 0.25 ? { ...leaf, tone: white } : leaf;
        }
    }
    for (const arm of arms) {
        for (const [index, [x, y, z]] of arm.entries()) {
            const thin = 1 - index / 11;
            yield* cover([x, y, z], 15 * thin + 2, Math.round(74 * thin));
            if (index % 2 === 0) {
                // Shoots hang over the beam.
                yield* cover([x + 5, y - 12 * thin, z + 5], 8 * thin + 1, Math.round(24 * thin));
            }
        }
    }
    for (const [index, at] of stem.entries()) {
        yield* cover(at, 8 + index * 0.25, 22);
    }
}

/** Puts the vine: up the post and over the rafters, thinner towards the wall. */
function* putVine(kit: Kit, ground: TerraceGround, season: Season | undefined, snow: boolean): Generator<void> {
    const { left, wall } = ground;
    const x = left + 6;
    const { front, back } = FRAME;
    const stem = Array.from({ length: 16 }, (_, index): Three => {
        const share = index / 15;
        const way = share * 9;
        return [x + Math.sin(way) * 6.4, floor + share * (BEAM + 2 - floor), front + Math.cos(way) * 6.4];
    });
    putLine(kit, stem, 1.7, '#6b4a38', { of: 'wood', sides: 7 });
    // Its arms lie on the rafters.
    const arms = [
        [front + 8, wall - 46],
        [front - 34, wall - 78],
        [front - 70, wall - 60],
        [back + 6, wall - 92],
    ].map(([z, to]) =>
        Array.from({ length: 9 }, (_, index): Three => {
            const share = index / 8;
            return [
                x - 6 + (to - x) * share,
                BEAM + 9 + Math.sin(share * 7 + z) * 1.6,
                z + Math.sin(share * 5 + z) * 7,
            ];
        }),
    );
    for (const arm of arms) {
        putLine(kit, [stem[15], ...arm], 1.1, '#6b4a38', { of: 'wood', sides: 6 });
    }
    yield;
    if (season === 'winter') {
        // Bare shoots, some of them hanging.
        for (const arm of arms) {
            for (const from of arm.slice(1)) {
                const to: Three = [
                    from[0] + kit.between(-9, 9),
                    from[1] + kit.between(-15, 5),
                    from[2] + kit.between(2, 9),
                ];
                putLine(kit, [from, onWay(from, to, 0.5), to], 0.5, '#7a5a46', { sides: 4 });
            }
        }
        return;
    }
    const colors = season === 'autumn' ? VINE_IN_AUTUMN : VINE;
    kit.leaves('leaf', vineLeaves(kit, arms, stem.slice(3), colors, snow));
    yield;
    if (season === 'spring') {
        for (const arm of arms) {
            for (const [ax, ay, az] of arm) {
                for (let one = 0; one < 5; one++) {
                    kit.ball(
                        1.9,
                        [ax + kit.between(-12, 12), ay + kit.between(-2, 9), az + kit.between(0, 13)],
                        '#ffffff',
                        { sides: 7 },
                    );
                }
            }
        }
    }
}

/** Puts a chair; its seat looks to the given side. */
function putChair(kit: Kit, [x, y, z]: Three, towards: 1 | -1): void {
    kit.moved([x, y, z], [0, towards > 0 ? -0.28 : Math.PI + 0.28, 0], () => {
        const metal = { of: 'satin', sides: 8 } as const;
        for (const side of [-9, 9]) {
            putRod(kit, [-9, 0, side], [-8, 20, side], 1.1, WOOD.dark, metal);
            putRod(kit, [10, 0, side], [8, 20, side], 1.1, WOOD.dark, metal);
            putRod(kit, [-8, 20, side], [-12, 45, side], 1.1, WOOD.dark, metal);
            putRod(kit, [-9, 30, side], [8, 29, side], 1, WOOD.dark, metal);
        }
        for (let slat = 0; slat < 4; slat++) {
            kit.box([1.6, 3.6, 20], [-9.6 - slat * 0.9, 26 + slat * 5.6, 0], WOOD.post, { of: 'wood', soft: 0.5 });
        }
        kit.box([19, 1.6, 20], [0, 20, 0], WOOD.post, { of: 'wood', soft: 0.6 });
        kit.box([18, 4, 18.5], [0.4, 22.6, 0], '#e2574c', { soft: 1.8 });
    });
}

/** What the season puts on the table. */
const ON_TABLE: Readonly<Partial<Record<Season, (kit: Kit, at: Three) => void>>> = {
    summer: (kit, [x, y, z]) => {
        // Lemonade in a jug, and two glasses.
        kit.rod([4.2, 5], 13, [x - 3, y + 6.5, z], '#ffd36e', { of: 'satin', sides: 18 });
        kit.rod([4.4, 4.2], 2.6, [x - 3, y + 14, z], '#e8f3f8', { of: 'satin', sides: 18 });
        kit.ring([3.6, 0.8], [x - 8.4, y + 8, z], '#e8f3f8', { of: 'satin', sides: 14 });
        for (const [dx, dz] of [
            [11, 5],
            [6, -8],
        ]) {
            kit.rod([2.7, 2.2], 8, [x + dx, y + 4, z + dz], '#ffdf96', { of: 'satin', sides: 14 });
        }
    },
    spring: (kit, [x, y, z]) => {
        kit.rod([6.4, 4.8], 9, [x, y + 4.5, z], '#e9e2d4', { sides: 20 });
        const colors = ['#f2c230', '#e8483f', '#e2557a', '#ffffff'];
        kit.leaves(
            'leaf',
            together(
                colors.map((color, index) =>
                    tulip(
                        kit,
                        [x + (index - 1.5) * 3.4, y + 8, z + ((index % 2) - 0.5) * 4],
                        14 + (index % 3) * 2,
                        color,
                    ),
                ),
            ),
        );
    },
    autumn: (kit, at) => putPumpkin(kit, at, 7.4),
};

/** Puts the table with two chairs; in winter these are put away. */
function putTable(kit: Kit, ground: TerraceGround, season: Season | undefined, snow: boolean): void {
    const { left, wall } = ground;
    const [x, z] = [wall - (wall - left) * 0.47, -34];
    const top = floor + 34;
    kit.rod([26, 26], 2.6, [x, top, z], WOOD.post, { of: 'wood', sides: 34 });
    kit.rod([2.4, 2.8], 32, [x, floor + 16, z], WOOD.dark, { of: 'satin', sides: 12 });
    kit.rod([3, 12], 3, [x, floor + 1.5, z], WOOD.dark, { of: 'satin', sides: 20 });
    if (season !== 'winter') {
        putChair(kit, [x - 41, floor, z + 5], 1);
        putChair(kit, [x + 41, floor, z - 3], -1);
        if (!snow && season) {
            ON_TABLE[season]?.(kit, [x, top + 1.3, z]);
        }
    }
    if (season === 'autumn' && !snow) {
        // Leaves that have blown onto the deck.
        kit.leaves(
            'leaf',
            Array.from({ length: 34 }, () => ({
                at: [kit.between(left, wall - 8), floor + 1.2, kit.between(TERRACE.back + 20, TERRACE.front - 4)],
                facing: [kit.between(-0.4, 0.4), 1, kit.between(0, 0.6)],
                size: kit.between(4.6, 7),
                tone: kit.varied(kit.one(VINE_IN_AUTUMN), 0.12),
            })),
        );
    }
    if (snow) {
        kit.ball(1, [x, top + 0.6, z], SNOW, { of: 'snow', sides: 28, stretch: [26.4, 8, 26.4] });
    }
}

/** Puts the snow on the deck and the pergola. */
function putSnow(kit: Kit, ground: TerraceGround): void {
    const { left, wall } = ground;
    const snow = { of: 'snow' } as const;
    const { front, back } = FRAME;
    const deep = TERRACE.front - TERRACE.back;
    kit.put(
        blanket([wall - left + 8, deep + 4, 7], 1.6, 0.8),
        [(wall + left) / 2 - 3, floor - 0.4, (TERRACE.front + TERRACE.back) / 2],
        SNOW,
        snow,
    );
    raftersOf(ground).forEach((rafter, index) =>
        kit.put(blanket([6.4, front - back + 31, 6], 1, index), [rafter, BEAM + 7.6, (front + back) / 2], SNOW, snow),
    );
    kit.put(blanket([wall - left + 14, 8, 5], 1.4, 3.3), [(wall + left - 14) / 2, BEAM - 0.4, front + 0.6], SNOW, snow);
}

/** The terrace itself: it is there with the room, whatever that reports. */
export const terracePart = partOf(
    'terrace',
    function* putTerrace(kit: Kit, ground: TerraceGround, season: Season | undefined, snow: boolean) {
        putDeck(kit, ground);
        yield;
        putPergola(kit, ground);
        putTable(kit, ground, season, snow);
        yield;
        yield* putVine(kit, ground, season, snow);
        if (snow) {
            putSnow(kit, ground);
        }
        yield;
    },
);

/**
 * Where the string of lights hangs: in two swags under the front beam, and on along the side and at the back.
 *
 * @param ground - The ground of the terrace.
 * @param ground.left - Its outer edge.
 * @param ground.wall - The wall.
 * @returns Its swags.
 */
export function swagsOf({ left, wall }: TerraceGround): readonly Swag[] {
    const y = BEAM - 8;
    const front = FRAME.front + 5;
    const back = FRAME.back + 6;
    const [from, to] = [left + 8, wall - 3];
    const middle = (from + to) / 2;
    return [
        [
            [from, y, front],
            [middle, y, front],
        ],
        [
            [middle, y, front],
            [to, y, front],
        ],
        [
            [from, y, front],
            [from, y, back],
        ],
        [
            [from, y, back],
            [middle + 14, y, back],
        ],
    ];
}

/** Its door in the side of the house. Closed it lies in the wall and is not seen, as in the drawing. */
export const terraceDoorPart = partOf(
    'terraceDoor',
    function* putDoor(
        kit: Kit,
        { wall }: TerraceGround,
        open: Exclude<Openness, 'closed'>,
        glass: Glass,
        { frame }: Pick<Colors, 'frame'>,
    ) {
        const [wide, high] = [46, 90];
        const leaf = { left: -wide, right: 0, bottom: 0, top: high };
        const hinge: Three = [wall - 2, floor + 1, -14];
        // Swung out it faces the eye. Tilted it stands along the wall, its foot there and its top leaning out.
        const leaning = new Matrix4().makeRotationZ(0.3).multiply(new Matrix4().makeRotationY(-Math.PI / 2));
        const [x, y, z] = new Euler().setFromRotationMatrix(leaning).toArray() as [number, number, number];
        kit.moved(hinge, open === 'open' ? [0, 0.3, 0] : [x, y, z], () => {
            putFrame(kit, leaf, { wide: 4.4, thick: 4.4, depth: 0, color: frame });
            putPane(kit, { left: leaf.left + 4, right: leaf.right - 4, bottom: 4, top: high - 4 }, -0.6, 'wall', glass);
            kit.box([1.8, 9, 3], [-wide + 6, high * 0.46, 3.6], '#aeb8c2', { of: 'metal', soft: 0.6 });
        });
        yield;
    },
);
