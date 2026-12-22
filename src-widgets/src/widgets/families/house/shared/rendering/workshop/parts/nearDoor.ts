/**
 * The front door from near: its leaf of painted wood, its wreath, its lock and its steps, as the drawing has it
 * (`FrontDoor`).
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/nearDoor
 * @remarks
 * Measures are units of the scene, `NEARER` for one of the drawing: the sill is at the height 0 and the depth of the wall
 * is 0. The door of the house in its garden is another one (`frontDoor`): so small, none of this would be seen.
 */
import type { Kit, Leaf, Three } from '../kit/Kit';
import { putGlow } from '../kit/glow';
import type { Opening } from '../kit/outlines';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import type { Bulb } from '../look/lampLight';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';

/** The opening of the door in the wall, with the frame in it. */
export const DOORWAY: Opening = { left: -90, right: 90, bottom: 0, top: 392 };

/** The leaf: half its width, its height, and the depth of its front. */
const LEAF = { half: 72.5, high: 375, front: -13 } as const;

/** Where the lock is, before the leaf. */
const LOCK = { x: 57, y: 172, z: LEAF.front + 1 } as const;

/** The wreath: its middle and how large it is. */
const WREATH = { y: 312, radius: 36, thick: 8 } as const;

/** The ground, and the two steps up to the sill: how wide, how deep and how high the top of each is. */
export const GROUND = -45;
export const STEPS = [
    { wide: 206, front: 86, top: 0 },
    { wide: 258, front: 138, top: -22.5 },
] as const;

const BRASS = '#d8b878';

/** The leaf with its fields. */
function putLeaf(kit: Kit, color: string): void {
    const { half, high, front } = LEAF;
    const wood = { of: 'wood', soft: 1.6 } as const;
    // The ground the fields lie on, and what is framed around them.
    kit.box([2 * half, high, 10], [0, high / 2, front - 13], kit.varied(color, 0.02), { of: 'wood', soft: 0 });
    for (const side of [-1, 1]) {
        kit.box([24, high, 13], [side * (half - 12), high / 2, front - 6.5], kit.varied(color, 0.04), wood);
    }
    for (const [from, to] of [
        [0, 24],
        [238, 266],
        [354, high],
    ]) {
        const at: Three = [0, (from + to) / 2, front - 6.8];
        kit.box([2 * half - 47, to - from, 13], at, kit.varied(color, 0.04), wood);
    }
    for (const [from, to] of [
        [24, 238],
        [266, 354],
    ]) {
        const [y, tall] = [(from + to) / 2, to - from];
        const wide = 2 * half - 48;
        // A bead along the frame, and the raised field with its broad bevel.
        for (const side of [-1, 1]) {
            kit.box([4, tall, 5], [side * (wide / 2 - 2), y, front - 3.6], times(toneOf(color), 0.94), {
                of: 'satin',
                soft: 1.8,
            });
            kit.box([wide, 4, 5], [0, y + side * (tall / 2 - 2), front - 3.6], times(toneOf(color), 0.94), {
                of: 'satin',
                soft: 1.8,
            });
        }
        kit.box([wide - 16, tall - 16, 14], [0, y, front - 9.4], kit.varied(color, 0.03), { of: 'wood', soft: 6.5 });
    }
}

/** The knob on its plate, and the lock below it. */
function putLock(kit: Kit): void {
    const { x, y, z } = LOCK;
    const metal = { of: 'metal', sides: 28 } as const;
    const flat = { ...metal, turn: [Math.PI / 2, 0, 0] } as const;
    kit.box([15, 66, 3], [x, y - 8, z], BRASS, { of: 'metal', soft: 1.3 });
    kit.rod([8, 9.5], 4, [x, y, z + 3], BRASS, flat);
    kit.rod([4, 4], 12, [x, y, z + 9], times(toneOf(BRASS), 0.8), flat);
    kit.ball(9.2, [x, y, z + 18], BRASS, { ...metal, stretch: [1, 1, 0.78] });
    kit.rod([5.2, 5.6], 4, [x, y - 26, z + 3], times(toneOf('#c9ced4'), 0.95), flat);
    kit.box([1.4, 6, 0.6], [x, y - 26, z + 5.1], '#1b1e24', { soft: 0 });
}

/**
 * The leaves of the wreath, around its ring.
 *
 * @yields {Leaf} One after the other.
 */
function* leavesOfWreath(kit: Kit, color: string, z: number): Iterable<Leaf> {
    const { y, radius, thick } = WREATH;
    for (let leaf = 0; leaf < 950; leaf++) {
        const way = kit.random() * Math.PI * 2;
        const around = kit.random() * Math.PI * 2;
        const far = thick * kit.between(0.75, 1.35);
        const out = radius + Math.cos(around) * far;
        const lean = kit.between(-0.5, 0.5);
        yield {
            at: [Math.cos(way) * out, y + Math.sin(way) * out, z + Math.sin(around) * far * 0.8],
            facing: [
                Math.cos(way) * Math.cos(around) - Math.sin(way) * lean,
                Math.sin(way) * Math.cos(around) + Math.cos(way) * lean,
                0.35 + Math.sin(around),
            ],
            size: kit.between(4.6, 8),
            long: 1.6,
            tone: times(kit.varied(color, 0.2), 0.72 + 0.4 * Math.max(0, Math.sin(around))),
        };
    }
}

/** Puts the wreath: twigs, leaves and berries. */
function putWreath(kit: Kit, { wreath, berry }: Pick<Colors, 'wreath' | 'berry'>): void {
    const { y, radius, thick } = WREATH;
    const z = LEAF.front + 7;
    kit.ring([radius, thick * 0.72], [0, y, z], times(toneOf(wreath), 0.45), { sides: 40 });
    kit.leaves('leaf', leavesOfWreath(kit, wreath, z));
    const berries: Three[] = [
        [0, -radius - 1, 10],
        [-9, -radius + 1.6, 9],
        [9, -radius + 1.6, 9],
        [-4.6, -radius + 8, 10],
        [4.8, -radius + 8, 10],
    ];
    for (let one = 0; one < 9; one++) {
        const way = 0.35 + one * 0.62;
        berries.push([
            Math.sin(way) * (radius + kit.between(-4, 4)),
            Math.cos(way) * (radius + kit.between(-4, 4)),
            thick,
        ]);
    }
    berries.forEach(([x, up, out], index) => {
        const size = index < 5 ? 5.4 : 3;
        kit.ball(size, [x, y + up, z + out], kit.varied(berry, 0.06), { of: 'satin', sides: 18 });
    });
}

/** The door in its opening, with its frame. */
export const nearDoorPart = partOf(
    'nearDoor',
    function* putNearDoor(kit: Kit, colors: Pick<Colors, 'door' | 'frame' | 'wreath' | 'berry'>, snow: boolean) {
        const { left, right, top } = DOORWAY;
        const frame = { of: 'satin', soft: 2 } as const;
        const thick = 17.5;
        for (const x of [left + thick / 2, right - thick / 2]) {
            kit.box([thick, top, 48], [x, top / 2, -15], colors.frame, frame);
            // A rebate, so the leaf does not end at a bare board.
            kit.box([5, top - 14, 12], [x * 0.88, (top - 14) / 2, -21], colors.frame, { of: 'satin', soft: 1 });
        }
        kit.box([right - left - 2 * thick, thick, 48], [0, top - thick / 2, -15], colors.frame, frame);
        kit.box([right - left + 14, 6, 34], [0, top + 3, -1], colors.frame, frame);
        if (snow) {
            kit.put(blanket([right - left + 12, 20, 8], 2, 3), [0, top + 5.4, 6], SNOW, { of: 'snow' });
        }
        yield;
        putLeaf(kit, colors.door);
        kit.box([2 * LEAF.half, 5, 26], [0, 2.4, -8], '#a7acb2', { of: 'metal', soft: 1 });
        putLock(kit);
        yield;
        putWreath(kit, colors);
    },
);

/** Before the lock, where its gleam is seen. */
const GLEAM: Three = [LOCK.x, LOCK.y, LOCK.z + 24];

/** The gleam around a lock that is open: a ring of light, and what shines beyond it. */
export const nearLockGleamPart = partOf('nearLockGleam', function* putNearLockGleam(kit: Kit) {
    putGlow(kit, GLEAM, 62, '#ffc56b', 0.95);
    kit.ring([18, 4], GLEAM, times(toneOf('#ffdf9a'), 1.5), { of: 'shining', sides: 48 });
    yield;
});

/**
 * What the gleam of the lock throws on the door once it is dark.
 *
 * @param scale - How many units of the scene are one of the lamps.
 * @returns It.
 */
export const nearLockLight = (scale: number): Bulb => ({
    at: [GLEAM[0] / scale, GLEAM[1] / scale, GLEAM[2] / scale + 3],
    power: 0.16,
});

/**
 * The mat: bristles of coir with a dark border.
 *
 * @yields {Leaf} One after the other.
 */
function* bristles(kit: Kit, half: number, [back, front]: readonly [number, number]): Iterable<Leaf> {
    for (let one = 0; one < 5200; one++) {
        const x = kit.between(-half, half);
        const z = kit.between(back, front);
        const isBorder = Math.min(half - Math.abs(x), z - back, front - z) < 6;
        yield {
            at: [x, STEPS[0].top + 2, z],
            facing: [0, 1, 0],
            size: kit.between(3.2, 4.6),
            tone: kit.varied(isBorder ? '#4a3524' : '#a37a4c', 0.16),
        };
    }
}

/** The two steps up to the sill, and the mat on them. */
export const nearStepsPart = partOf('nearSteps', function* putNearSteps(kit: Kit, base: string, snow: boolean) {
    const back = -30;
    STEPS.forEach(({ wide, front, top }) => {
        const deep = front - back;
        // The tread stands out over the riser a little.
        kit.box([wide, 9, deep], [0, top - 4.5, back + deep / 2], kit.varied(base, 0.03), { of: 'plaster', soft: 2 });
        kit.box([wide - 8, 16, deep - 5], [0, top - 15, back + (deep - 5) / 2], times(toneOf(base), 0.9), {
            of: 'plaster',
            soft: 1,
        });
    });
    yield;
    const mat = { half: 56, back: 24, front: 72 } as const;
    kit.box([2 * mat.half, 3, mat.front - mat.back], [0, 1.4, (mat.front + mat.back) / 2], '#3d2c1f', { soft: 1 });
    kit.leaves('blade', bristles(kit, mat.half, [mat.back, mat.front]));
    yield;
    if (snow) {
        const lying = { of: 'snow' } as const;
        const [upper, lower] = STEPS;
        // The mat is swept, and so is the way to it.
        for (const side of [-1, 1]) {
            kit.put(blanket([42, 112, 7], 2.5, side + 2), [side * 82, upper.top - 0.6, 29], SNOW, lying);
            kit.put(blanket([76, 52, 8], 2.5, side + 5), [side * 91, lower.top - 0.6, 112], SNOW, lying);
        }
        kit.put(blanket([128, 46, 3], 0.6, 9), [0, lower.top - 0.6, 110], SNOW, lying);
    }
});
