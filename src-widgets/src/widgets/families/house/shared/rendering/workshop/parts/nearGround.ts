/**
 * What is before the front door from near: the path, the grass beside it or the snow, and what the season puts there, as
 * the drawing has it (`BesideDoor`).
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/nearGround
 * @remarks
 * Measures are units of the scene, `NEARER` for one of the drawing.
 */
import type { Season } from '../../../season';
import { foliage, putFir } from '../kit/growth';
import type { Tone } from '../kit/heap';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { shape } from '../kit/shapes';
import { net, SNOW } from '../kit/snow';
import { lit, mixed, times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import { GROUND, STEPS } from './nearDoor';

/** How far the ground reaches: beyond every box, and as far to the front as it is seen. */
const LAND = { half: 2400, back: -30, front: 420 } as const;

/** The path up to the steps. */
const PATH = { half: 124, back: STEPS[1].front } as const;

const isPath = (x: number, z: number): boolean => Math.abs(x) < PATH.half + 4 && z > PATH.back - 8;
const isSteps = (x: number, z: number): boolean => Math.abs(x) < STEPS[1].wide / 2 + 3 && z < STEPS[1].front + 2;

/**
 * The blades of the grass: many before the door, few far beside it.
 *
 * @yields {Leaf} One after the other.
 */
function* bladesOf(kit: Kit, greens: readonly Tone[]): Iterable<Leaf> {
    for (let blade = 0; blade < 26000; blade++) {
        const isNear = blade < 15000;
        const x = isNear ? kit.between(-560, 560) : kit.between(-LAND.half, LAND.half);
        const z = kit.between(4, 300);
        if (!isPath(x, z) && !isSteps(x, z)) {
            yield {
                at: [x, GROUND, z],
                facing: [0, 1, 0],
                size: kit.between(9, 19) * (isNear ? 1 : 1.3),
                tone: times(kit.one(greens), kit.between(0.86, 1.12)),
            };
        }
    }
}

/** How high the snow lies: over the grass, thinner on the path, which is trodden. */
function snowAt(x: number, z: number): number {
    const drift = 3 * Math.sin(x * 0.017 + z * 0.011) + 2 * Math.sin(x * 0.041 - z * 0.03 + 1.4);
    const aside = Math.min(1, Math.max(0, (Math.abs(x) - PATH.half + 18) / 44));
    const tread = 1.6 * Math.sin(z * 0.11 + x * 0.04) * Math.sin(x * 0.07 + 0.6);
    const share = aside * aside * (3 - 2 * aside);
    return GROUND + 5 + tread * (1 - share) + share * (19 + drift);
}

/** The ground before the wall: grass and a path of stones, or snow. */
export const nearGroundPart = partOf(
    'nearGround',
    function* putNearGround(
        kit: Kit,
        { groundFar, groundNear }: Pick<Colors, 'groundFar' | 'groundNear'>,
        rests: boolean,
        snow: boolean,
    ) {
        const { half, back, front } = LAND;
        if (snow) {
            const across = [
                ...Array.from({ length: 18 }, (_, index) => -half + index * 100),
                ...Array.from({ length: 121 }, (_, index) => -600 + index * 10),
                ...Array.from({ length: 18 }, (_, index) => 700 + index * 100),
            ];
            const along = Array.from({ length: 46 }, (_, index) => back + index * 10);
            kit.put(
                net(across, along, (x, z) => [x, snowAt(x, z), z]),
                [0, 0, 0],
                SNOW,
                { of: 'snow' },
            );
            return;
        }
        const [near, far] = [toneOf(groundNear), toneOf(groundFar)];
        kit.put(
            shape('sheet', 2 * half, front - back, 24, 4),
            [0, GROUND, (front + back) / 2],
            times(mixed(near, far, 0.2), 0.62),
            { of: 'lawn', turn: [-Math.PI / 2, 0, 0] },
        );
        // Stones as they come, the joints narrow.
        const stone = { of: 'plaster', soft: 3 } as const;
        for (let z: number = PATH.back + 6, row = 0; z < front; z += 56, row++) {
            const cuts = row % 2 ? [-PATH.half, -34, 52, PATH.half] : [-PATH.half, -58, 26, PATH.half];
            cuts.slice(1).forEach((right, index) => {
                const left = cuts[index];
                kit.box(
                    [right - left - 4, 12, 52],
                    [(left + right) / 2, GROUND + kit.between(-1, 0.6), z + 26],
                    kit.varied('#cbc2b2', 0.07),
                    stone,
                );
            });
        }
        yield;
        const light: Tone = rests ? [0.98, 1.16, 0.98] : [1.16, 1.02, 0.74];
        const greens = [0, 0.3, 0.6].map(share => lit(mixed(near, far, share), light));
        if (rests) {
            greens.push(mixed(greens[1], toneOf('#dfe9ea'), 0.3));
        }
        kit.leaves('blade', bladesOf(kit, greens));
    },
);

/** Where the pot stands. */
const BESIDE: Three = [178, GROUND, 74];

/** Puts a pot of clay with its rim and its earth. */
function putPot(kit: Kit, [x, y, z]: Three, color: string): void {
    const clay = { sides: 44 } as const;
    kit.rod([42, 30], 64, [x, y + 32, z], color, clay);
    kit.rod([50, 48], 20, [x, y + 73, z], times(toneOf(color), 1.04), clay);
    kit.ring([48.5, 2.6], [x, y + 82, z], color, { sides: 44, turn: [Math.PI / 2, 0, 0] });
    kit.rod([46, 46], 1, [x, y + 83, z], '#3f2d20', clay);
}

/** Puts a tulip, its petals leaning together. */
function tulip(kit: Kit, [x, y, z]: Three, high: number, color: string): Leaf[] {
    kit.rod([1.7, 2.2], high, [x, y + high / 2, z], '#5a9544', { sides: 8 });
    const top = y + high;
    kit.ball(1, [x, top + 9, z], times(toneOf(color), 0.8), { sides: 16, stretch: [8.5, 12, 8.5] });
    for (let petal = 0; petal < 6; petal++) {
        const way = (petal * Math.PI) / 3 + 0.4;
        const out = petal % 2 ? 5 : 6.2;
        kit.ball(1, [x + Math.cos(way) * out, top + 12, z + Math.sin(way) * out], kit.varied(color, 0.07), {
            sides: 14,
            stretch: [5.2, 14, 5.2],
            turn: [-Math.sin(way) * 0.1, 0, Math.cos(way) * 0.1],
        });
    }
    return Array.from({ length: 5 }, (_, leaf) => {
        const way = leaf * 2.4;
        return {
            at: [x + Math.cos(way) * 9, y + 16, z + Math.sin(way) * 9],
            facing: [Math.cos(way), 0.5, Math.sin(way) + 0.7],
            size: kit.between(17, 22),
            long: 2.1,
            tone: kit.varied('#5c9a45', 0.12),
        };
    });
}

/** Puts a pumpkin of ten ribs. */
function putPumpkin(kit: Kit, [x, y, z]: Three, size: number): void {
    for (let rib = 0; rib < 10; rib++) {
        const way = (rib / 10) * Math.PI * 2 + 0.3;
        kit.ball(
            1,
            [x + Math.cos(way) * size * 0.52, y + size * 0.74, z + Math.sin(way) * size * 0.52],
            kit.varied(rib % 2 ? '#e97f25' : '#dc7120', 0.05),
            { of: 'satin', sides: 26, stretch: [size * 0.52, size * 0.78, size * 0.52] },
        );
    }
    const stem = { sides: 10, turn: [0, 0, -0.28] } as const;
    kit.rod([size * 0.1, size * 0.17], size * 0.5, [x + size * 0.06, y + size * 1.6, z], '#6b7434', stem);
}

/**
 * The needles of a fir that has more room than one in a wood.
 *
 * @yields {Leaf} One after the other.
 */
function* broader(needles: Iterable<Leaf>, [x, z]: readonly [number, number], by: number): Iterable<Leaf> {
    for (const needle of needles) {
        const [nx, ny, nz] = needle.at;
        yield { ...needle, at: [x + (nx - x) * by, ny, z + (nz - z) * by], size: needle.size * 0.78, long: 2.6 };
    }
}

/** What stands beside the door by the season. */
const BESIDE_DOOR: Readonly<Record<Season, (kit: Kit, foot: Three, snow: boolean) => void>> = {
    spring: (kit, foot) => {
        putPot(kit, foot, '#b5653c');
        const [x, y, z] = foot;
        const flowers = [
            [-26, 66, '#f2c230', 6],
            [26, 70, '#e2557a', 10],
            [2, 86, '#e8483f', -8],
            [-8, 52, '#fff3e0', 26],
            [14, 58, '#f2c230', 24],
            [-22, 80, '#e2557a', -16],
        ] as const;
        kit.leaves(
            'leaf',
            flowers.flatMap(([dx, high, color, dz]) => tulip(kit, [x + dx, y + 82, z + dz], high, color)),
        );
    },
    summer: (kit, foot) => {
        putPot(kit, foot, '#b5653c');
        const [x, y, z] = foot;
        const at: Three = [x, y + 110, z];
        kit.ball(38, at, times(toneOf('#3f7a34'), 0.5), { stretch: [1.1, 0.8, 1] });
        kit.leaves('leaf', foliage(kit, at, 54, { count: 1100, size: 13, colors: ['#4f8f3f', '#5f9d4a', '#3f7a34'] }));
        for (let flower = 0; flower < 42; flower++) {
            const way = flower * 2.4;
            const up = kit.between(-0.15, 1);
            const out = Math.sqrt(1 - up * up) * 57;
            const [fx, fy, fz] = [x + Math.cos(way) * out, y + 110 + up * 50, z + Math.sin(way) * out];
            // A geranium: a ball of small flowers.
            for (let one = 0; one < 7; one++) {
                const turn = one * 1.05;
                const off = one ? 4.4 : 0;
                kit.ball(
                    3.4,
                    [fx + Math.cos(turn) * off, fy + Math.sin(turn) * off, fz + (one ? 1 : 3)],
                    kit.varied('#e2414f', 0.14),
                    { sides: 9 },
                );
            }
        }
    },
    autumn: (kit, [x, y, z]) => {
        putPumpkin(kit, [x + 6, y, z - 8], 46);
        putPumpkin(kit, [x - 32, y, z + 74], 29);
    },
    winter: (kit, foot, snow) => {
        putPot(kit, foot, '#7f4d3a');
        const [x, y, z] = foot;
        const needles = ['#3d7449', '#4a8253', '#35683f'];
        // As many again: from near each needle is seen.
        for (let half = 0; half < 2; half++) {
            kit.leaves('leaf', broader(putFir(kit, [x, y + 66, z], 172, needles, '#6b4a38', snow), [x, z], 1.45));
        }
        if (snow) {
            kit.ring([44, 5], [x, y + 85, z], SNOW, { of: 'snow', sides: 40, turn: [Math.PI / 2, 0, 0] });
        }
    },
};

/** The pot, the pumpkins or the small fir beside the front door. */
export const nearSeasonPart = partOf('nearSeason', function* putNearSeason(kit: Kit, season: Season, snow: boolean) {
    const [x, y, z] = BESIDE;
    BESIDE_DOOR[season](kit, [x, y + (snow ? 14 : 0), z], snow);
    yield;
    if (season === 'autumn' && !snow) {
        const colors = ['#d9772b', '#c4511f', '#e8a535', '#9c4a22'];
        kit.leaves(
            'leaf',
            Array.from({ length: 330 }, (_, index): Leaf => {
                // Some of them on the steps.
                const step = index < 14 ? STEPS[index % 2] : undefined;
                const at: Three = step
                    ? [
                          kit.between(-step.wide / 2, step.wide / 2),
                          step.top + 1.4,
                          kit.between(step.front - 40, step.front - 5),
                      ]
                    : [kit.between(-900, 900), GROUND + 8, kit.between(12, 280)];
                return {
                    at,
                    facing: [kit.between(-0.5, 0.5), 1, kit.between(-0.1, 0.7)],
                    size: kit.between(11, 18),
                    tone: kit.varied(kit.one(colors), 0.14),
                };
            }),
        );
    }
});
