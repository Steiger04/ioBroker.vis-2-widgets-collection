/**
 * What grows, made of single leaves: trees, firs, shrubs and the lawn.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/growth
 */
import type { Tone } from './heap';
import type { Kit, Leaf, Three } from './Kit';
import { times, toneOf } from './tones';

/**
 * A cloud of leaves on the skin of a ball, darker towards the ground; each leaf is made when it is asked for.
 *
 * @yields {Leaf} One after the other.
 */
export function* foliage(
    kit: Kit,
    [x, y, z]: Three,
    radius: number,
    { count, size, colors, flat = 0.86 }: { count: number; size: number; colors: readonly string[]; flat?: number },
): Iterable<Leaf> {
    for (let leaf = 0; leaf < count; leaf++) {
        const up = kit.between(-1, 1);
        const way = kit.random() * Math.PI * 2;
        const out = Math.sqrt(1 - up * up);
        const far = radius * kit.between(0.72, 1.04);
        const [nx, nz] = [out * Math.cos(way), out * Math.sin(way)];
        const stray = (): number => kit.between(-0.3, 0.3);
        yield {
            at: [x + nx * far, y + up * far * flat, z + nz * far],
            facing: [nx + stray(), up + stray(), nz + stray()],
            size: size * kit.between(0.7, 1.3),
            tone: times(kit.varied(kit.one(colors), 0.1), 1.02 + 0.22 * (up * 0.5 + 0.5)),
        };
    }
}

/**
 * The leaves of several plants, one plant after the other.
 *
 * @yields {Leaf} One after the other.
 */
export function* together(plants: Iterable<Iterable<Leaf>>): Iterable<Leaf> {
    for (const plant of plants) {
        yield* plant;
    }
}

/** The crown of a tree: where its clouds of leaves are and how large, for one 330 high; as the drawing has them. */
const CROWN = [
    [0, 200, 0, 66],
    [-52, 176, 14, 52],
    [54, 172, 10, 54],
    [6, 164, 46, 50],
    [-34, 226, -6, 54],
    [38, 230, -2, 54],
    [2, 268, 0, 48],
] as const;

/**
 * Puts a tree in leaf.
 *
 * @param kit - The kit.
 * @param foot - Where it stands.
 * @param height - How high it is.
 * @param colors - The colours of its leaves and of its trunk.
 * @param colors.leaves - Those of its leaves.
 * @param colors.trunk - That of its trunk.
 */
export function putTree(
    kit: Kit,
    foot: Three,
    height: number,
    {
        leaves,
        trunk,
    }: { readonly leaves: readonly [dark: string, middle: string, light: string]; readonly trunk: string },
): void {
    const [x, y, z] = foot;
    const scale = height / 316;
    kit.rod([7 * scale, 12 * scale], 170 * scale, [x, y + 85 * scale, z], trunk, { of: 'wood', sides: 10 });
    const inside: Tone = times(toneOf(leaves[0]), 0.9);
    const clouds = CROWN.map(([dx, dy, dz, radius]) => {
        const at = [x + dx * scale, y + dy * scale, z + dz * scale] as const;
        kit.ball(radius * scale * 0.8, at, inside);
        return foliage(kit, at, radius * scale, { count: 1500, size: 7.4 * scale, colors: leaves });
    });
    kit.leaves('leaf', together(clouds));
}

/**
 * The needles of a fir: branches in rings, each a fan of needles that hangs a little.
 *
 * @yields {Leaf} One after the other.
 */
function* needlesOf(kit: Kit, [x, y, z]: Three, height: number, colors: readonly string[]): Iterable<Leaf> {
    const wide = height * 0.23;
    const rings = 15;
    for (let ring = 0; ring < rings; ring++) {
        const share = ring / rings;
        const reach = wide * ((1 - share) ** 0.9 * 0.97 + 0.03);
        const high = y + height * (0.12 + share * 0.86);
        for (let needle = Math.round(110 * (1 - share) + 16); needle > 0; needle--) {
            const way = kit.random() * Math.PI * 2;
            // Fuller here, thinner there: the branches.
            const branch = 0.84 + 0.16 * Math.sin(way * 7 + ring * 2.1);
            const out = Math.sqrt(kit.between(0.12, 1));
            const far = reach * out * branch;
            yield {
                at: [
                    x + Math.cos(way) * far,
                    high - out ** 1.7 * reach * 0.34 + kit.between(-1, 1) * height * 0.008,
                    z + Math.sin(way) * far,
                ],
                facing: [Math.cos(way) * 0.6, 0.9, Math.sin(way) * 0.6],
                size: height * kit.between(0.026, 0.044),
                long: 1.5,
                tone: times(kit.varied(kit.one(colors), 0.1), 0.6 + 0.5 * out),
            };
        }
    }
}

/**
 * Puts the trunk of a fir.
 *
 * @param kit - The kit.
 * @param foot - Where it stands.
 * @param height - How high it is.
 * @param colors - The colours of its needles.
 * @param trunk - The colour of its trunk.
 * @returns Its needles, to be put with those of others.
 */
export function putFir(
    kit: Kit,
    foot: Three,
    height: number,
    colors: readonly string[],
    trunk: string,
): Iterable<Leaf> {
    const [x, y, z] = foot;
    kit.rod([height * 0.018, height * 0.028], height * 0.2, [x, y + height * 0.08, z], trunk, { sides: 7 });
    kit.rod([0.2, height * 0.23 * 0.55], height * 0.84, [x, y + height * 0.53, z], times(toneOf(colors[0]), 0.42), {
        sides: 10,
    });
    return needlesOf(kit, foot, height, colors);
}
