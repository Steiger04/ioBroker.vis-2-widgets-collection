/**
 * Trees that lose their leaves: boughs that part again and again, and on them, by the season, leaves, blossoms or snow.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/trees
 */
import type { Tone } from './heap';
import type { Kit, Leaf, Three } from './Kit';
import { SNOW } from './snow';
import { times, toneOf } from './tones';

/** What a tree wears. */
export interface TreeLook {
    readonly trunk: string;
    /** The colours of its leaves; none for a bare one. */
    readonly leaves?: readonly [dark: string, middle: string, light: string];
    /** Whether it is in blossom. */
    readonly blossoms?: boolean;
    /** Whether snow lies on it. */
    readonly snow: boolean;
}

/** A bough from its foot to its end. */
interface Bough {
    readonly from: Three;
    readonly to: Three;
    readonly thick: number;
    /** How often it has parted: 0 is the trunk. */
    readonly order: number;
}

const along = (from: Three, way: Three, far: number): Three => [
    from[0] + way[0] * far,
    from[1] + way[1] * far,
    from[2] + way[2] * far,
];

const unit = ([x, y, z]: Three): Three => {
    const length = Math.hypot(x, y, z) || 1;
    return [x / length, y / length, z / length];
};

/** How a rod has to be turned to point somewhere. */
const pointing = ([x, y, z]: Three): Three => [Math.atan2(z, y), 0, Math.asin(-x)];

/** Into how many a bough parts, by how often it has parted already. */
const PARTS = [7, 4, 4, 3] as const;

/** The boughs of a tree, the trunk first. */
function boughsOf(kit: Kit, foot: Three, height: number, orders: number): Bough[] {
    const all: Bough[] = [];
    const grow = (from: Three, way: Three, long: number, thick: number, order: number): void => {
        const to = along(from, way, long);
        all.push({ from, to, thick, order });
        if (order >= orders) {
            return;
        }
        const parts = PARTS[order];
        const start = kit.random() * Math.PI * 2;
        for (let part = 0; part < parts; part++) {
            const isLast = part === parts - 1;
            const share = order ? 0.45 + (0.55 * (part + 1)) / parts : 0.66 + (0.34 * part) / (parts - 1);
            const round = start + part * 2.4 + kit.between(-0.3, 0.3);
            // The last one goes on, the others lean away.
            const lean = isLast
                ? 0.16
                : (order ? 0.62 : 0.86) * kit.between(0.8, 1.2) * (order ? 1 : 1.25 - 0.55 * share);
            const out = Math.tan(lean);
            const next = unit([
                way[0] + Math.cos(round) * out,
                way[1] + (order ? 0.16 : 0),
                way[2] + Math.sin(round) * out,
            ]);
            grow(
                along(from, way, long * share),
                next,
                height * [0, 0.3, 0.17, 0.1, 0.055][order + 1] * kit.between(0.82, 1.15),
                thick * (order ? 0.6 : 0.46),
                order + 1,
            );
        }
    };
    grow(foot, [0.015, 1, 0], height * 0.5, height * 0.034, 0);
    return all;
}

/** The snow on a bough: only where it lies flat enough. */
function putSnowOn(kit: Kit, { from, to, thick, order }: Bough): void {
    const way = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
    if (!order || way[1] > 0.93) {
        return;
    }
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const wide = Math.max(1.1, thick * 0.95);
    const middle = along(from, way, long * 0.5);
    kit.rod([wide * 0.55, wide], long * 0.94, [middle[0], middle[1] + thick * 0.7 + 0.5, middle[2]], SNOW, {
        of: 'snow',
        sides: 6,
        turn: pointing(way),
    });
}

/**
 * The leaves around the end of a bough: loose, each looking its own way, lighter towards the sky.
 *
 * @yields {Leaf} One after the other.
 */
function* clump(
    kit: Kit,
    at: Three,
    radius: number,
    { leaves, blossoms, snow }: TreeLook & { leaves: NonNullable<TreeLook['leaves']> },
    { size, high }: { readonly size: number; readonly high: number },
): Iterable<Leaf> {
    const tones = leaves.map(toneOf);
    const [white, blossom] = [toneOf(SNOW), toneOf('#ffffff')];
    for (let leaf = 0; leaf < 250; leaf++) {
        const up = kit.between(-1, 1);
        const round = kit.random() * Math.PI * 2;
        const out = Math.sqrt(1 - up * up);
        const far = radius * kit.between(0.2, 1.12) ** 0.55;
        const way: Three = [out * Math.cos(round), up, out * Math.sin(round)];
        const stray = (): number => kit.between(-0.62, 0.62);
        const lies = snow && up > kit.between(-0.1, 0.5);
        const pick = kit.random() + up * 0.28 + high * 0.35;
        const own: Tone = lies
            ? white
            : blossoms && kit.random() < 0.16
              ? blossom
              : tones[pick < 0.4 ? 0 : pick < 0.95 ? 1 : 2];
        yield {
            at: [at[0] + way[0] * far, at[1] + way[1] * far * 0.82, at[2] + way[2] * far],
            facing: [way[0] + stray(), way[1] + 0.35 + stray(), way[2] + stray()],
            size: size * kit.between(0.65, 1.3),
            tone: times(own, lies ? kit.between(0.92, 1.04) : kit.between(0.86, 1.14) * (0.8 + 0.3 * (up * 0.5 + 0.5))),
        };
    }
}

/**
 * Puts a tree.
 *
 * @param kit - The kit.
 * @param foot - Where it stands.
 * @param height - How high it is.
 * @param look - What it wears.
 */
export function putTree(kit: Kit, foot: Three, height: number, look: TreeLook): void {
    const { trunk, leaves, snow } = look;
    const boughs = boughsOf(kit, foot, height, leaves ? 2 : 4);
    for (const bough of boughs) {
        const { from, to, thick, order } = bough;
        const way = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
        const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        kit.rod([thick * (order ? 0.5 : 0.62), thick], long, along(from, way, long / 2), trunk, {
            of: order < 2 ? 'wood' : 'matte',
            sides: [12, 8, 6, 4, 3][order],
            turn: pointing(way),
        });
        if (snow && !leaves) {
            putSnowOn(kit, bough);
        }
    }
    if (!leaves) {
        return;
    }
    const ends = boughs.filter(({ order }) => order === 2).map(({ to }) => to);
    const [least, most] = [Math.min(...ends.map(([, y]) => y)), Math.max(...ends.map(([, y]) => y))];
    const inside = times(toneOf(leaves[0]), 0.62);
    for (const end of ends) {
        const radius = height * kit.between(0.075, 0.125);
        const high = (end[1] - least) / (most - least);
        kit.ball(radius * 0.52, end, inside, { sides: 8 });
        kit.leaves('leaf', [...clump(kit, end, radius, { ...look, leaves }, { size: height * 0.0215, high })]);
    }
}
