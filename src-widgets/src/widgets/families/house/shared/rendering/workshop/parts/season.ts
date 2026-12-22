/**
 * What the season brings into the garden, as the drawing has it (`InGarden`, `BesideDoor`): tulips, a meadow in flower and
 * a parasol, fallen leaves and pumpkins, a snowman; and beside the front door a pot with what grows then.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/season
 */
import type { OutsideDescription } from '../../../drawing/pictureDescription';
import { TULIPS } from '../../../drawing/plants';
import type { Season } from '../../../season';
import type { Eye } from '../../pictureSpace';
import { foliage, putFir } from '../kit/growth';
import type { Kit, Leaf, Three } from '../kit/Kit';
import { SNOW } from '../kit/snow';
import { partOf } from '../scenes/scene';
import { groundAt, isPaved, isTaken, snowAt, treeFeet, type Taken } from './land';

/** The parasol: where its foot stands and how high it is; and the colours of its panels. */
const PARASOL = { foot: [-352, 0, 118], high: 128, wide: 68, panels: ['#f7f1e4', '#e2574c'], sides: 8 } as const;

/** A parasol and a deckchair, for dry summer days beside a house that has nothing else there. */
export const parasolPart = partOf('parasol', function* putParasol(kit: Kit) {
    const { foot, high, wide, panels, sides } = PARASOL;
    const [x, y, z] = foot;
    kit.rod([1.8, 1.8], high, [x, y + high / 2, z], '#e9e2d4', { of: 'satin' });
    kit.rod([13, 16], 6, [x, y + 3, z], '#9a9a96', { of: 'plaster', sides: 20 });
    const top: Three = [x, y + high + 4, z];
    const rim = (index: number): Three => {
        const way = ((index + 0.5) / sides) * Math.PI * 2;
        return [x + Math.cos(way) * wide, y + high - 26, z + Math.sin(way) * wide];
    };
    for (let panel = 0; panel < sides; panel++) {
        const color = panels[panel % 2];
        kit.panel([top, rim(panel), rim(panel + 1)], color);
        // The edge that hangs down.
        const [a, b] = [rim(panel), rim(panel + 1)];
        kit.panel([a, [a[0], a[1] - 7, a[2]], [b[0], b[1] - 7, b[2]]], color);
        kit.panel([a, [b[0], b[1] - 7, b[2]], b], color);
    }
    // A deckchair in its shade.
    const wood = { of: 'wood', soft: 0.6 } as const;
    for (const side of [-13, 13]) {
        kit.box([62, 2.6, 2.6], [x + 6, 16, z + 20 + side], '#a8754a', { ...wood, turn: [0, 0, 0.62] });
        kit.box([46, 2.6, 2.6], [x + 10, 13, z + 20 + side], '#a8754a', { ...wood, turn: [0, 0, -0.55] });
    }
    kit.box([34, 1.4, 24], [x + 20, 22, z + 20], '#3f8fc9', { soft: 0.5, turn: [0, 0, 0.62] });
    kit.box([24, 1.4, 24], [x - 5, 11, z + 20], '#3f8fc9', { soft: 0.5, turn: [0, 0, 0.12] });
    yield;
});

/**
 * Puts a tulip.
 *
 * @param kit - The kit.
 * @param foot - Where it stands.
 * @param high - How high it is.
 * @param color - Its colour.
 * @returns Its leaves, to be put with those of others.
 */
export function tulip(kit: Kit, foot: Three, high: number, color: string): Leaf[] {
    const [x, y, z] = foot;
    kit.rod([0.7, 0.9], high, [x, y + high / 2, z], '#4f8a3c', { sides: 5 });
    const wide = high * 0.17;
    kit.ball(1, [x, y + high * 1.02, z], kit.varied(color, 0.08), {
        sides: 10,
        stretch: [wide, high * 0.2, wide],
    });
    for (let petal = 0; petal < 3; petal++) {
        const way = petal * 2.1 + 0.6;
        kit.ball(1, [x + Math.cos(way) * wide * 0.5, y + high * 1.12, z + Math.sin(way) * wide * 0.5], color, {
            sides: 7,
            stretch: [wide * 0.55, high * 0.17, wide * 0.55],
        });
    }
    return [-1, 1].map(side => ({
        at: [x + side * high * 0.1, y + high * 0.34, z],
        facing: [side * 0.5, 0.25, 1],
        size: high * 0.3,
        long: 1.7,
        tone: kit.varied('#5c9a45', 0.1),
    }));
}

/**
 * Puts a pumpkin of eight ribs.
 *
 * @param kit - The kit.
 * @param foot - Where it lies.
 * @param size - How large it is.
 */
export function putPumpkin(kit: Kit, foot: Three, size: number): void {
    const [x, y, z] = foot;
    for (let rib = 0; rib < 8; rib++) {
        const way = (rib / 8) * Math.PI * 2;
        kit.ball(
            1,
            [x + Math.cos(way) * size * 0.5, y + size * 0.74, z + Math.sin(way) * size * 0.5],
            kit.varied(rib % 2 ? '#e97f25' : '#d96d1d', 0.05),
            { of: 'satin', sides: 14, stretch: [size * 0.62, size * 0.78, size * 0.62] },
        );
    }
    kit.rod([size * 0.09, size * 0.15], size * 0.5, [x + size * 0.05, y + size * 1.62, z], '#5c6b2e', {
        sides: 7,
        turn: [0, 0, -0.25],
    });
}

/** Puts the pot beside the door. */
function putPot(kit: Kit, [x, y, z]: Three, color: string): void {
    kit.rod([11.5, 8], 19, [x, y + 9.5, z], color, { sides: 24 });
    kit.rod([13, 13], 5, [x, y + 19, z], color, { sides: 24 });
    kit.rod([11, 11], 1, [x, y + 21.4, z], '#4a3526', { sides: 20 });
}

/** What stands beside the door. */
const BESIDE_DOOR: Readonly<Record<Season, (kit: Kit, foot: Three, snow: boolean) => void>> = {
    spring: (kit, [x, y, z]) => {
        putPot(kit, [x, y, z], '#b5653c');
        const flowers = [
            [-6, 24, '#f2c230', 2],
            [6.5, 25, '#e2557a', 3],
            [0, 31, '#e8483f', -2],
            [-2, 21, '#fff3e0', 7],
        ] as const;
        kit.leaves(
            'leaf',
            flowers.flatMap(([dx, high, color, dz]) => tulip(kit, [x + dx, y + 20, z + dz], high, color)),
        );
    },
    summer: (kit, [x, y, z]) => {
        putPot(kit, [x, y, z], '#b5653c');
        kit.leaves(
            'leaf',
            foliage(kit, [x, y + 27, z], 13, { count: 260, size: 5, colors: ['#4f8f3f', '#5f9d4a', '#3f7a34'] }),
        );
        for (let flower = 0; flower < 26; flower++) {
            const way = flower * 2.4;
            const up = kit.between(0.05, 1);
            const out = Math.sqrt(1 - up * up) * 14;
            const at: Three = [x + Math.cos(way) * out, y + 27 + up * 13, z + Math.sin(way) * out];
            kit.ball(2.5, at, kit.varied('#e2414f', 0.15), { sides: 8 });
        }
    },
    autumn: (kit, [x, y, z]) => {
        putPumpkin(kit, [x + 6, y, z], 13.5);
        putPumpkin(kit, [x - 15, y, z + 14], 8.6);
    },
    winter: (kit, [x, y, z], snow) => {
        putPot(kit, [x, y, z], '#7f4d3a');
        const needles = ['#3d7449', '#4a8253', '#35683f'];
        kit.leaves('leaf', putFir(kit, [x, y + 17, z], 50, needles, '#6b4a38', snow));
    },
};

/** The pot, the pumpkins or the small fir beside the front door. */
export const besideDoorPart = partOf(
    'besideDoor',
    function* putBesideDoor(kit: Kit, season: Season, snow: boolean, { x }: { readonly x: number }) {
        BESIDE_DOOR[season](kit, [x + 2, snow ? 4 : 0, 42], snow);
        yield;
    },
);

/** Tulips in loose groups. */
function putTulips(kit: Kit, taken: Taken): void {
    const leaves: Leaf[] = [];
    for (let group = 0; group < 17; group++) {
        const [cx, cz] = [-560 + group * 62 + kit.between(-18, 18), kit.between(70, 330)];
        const color = TULIPS[group % TULIPS.length];
        for (let one = 0; one < 7; one++) {
            const [x, z] = [cx + kit.between(-17, 17), cz + kit.between(-12, 12)];
            if (!isPaved(x, z) && !isTaken(taken, x, z)) {
                leaves.push(...tulip(kit, [x, groundAt(x, z), z], kit.between(15, 21), color));
            }
        }
    }
    kit.leaves('leaf', leaves);
}

/** A meadow in flower. */
function putMeadow(kit: Kit, taken: Taken): void {
    for (let flower = 0; flower < 420; flower++) {
        const x = kit.between(-900, 1000);
        const z = 430 - kit.random() ** 1.3 * 700;
        if (!isPaved(x, z) && !isTaken(taken, x, z)) {
            kit.ball(1, [x, groundAt(x, z) + 6, z], kit.one(['#ffffff', '#ffd94a', '#ffffff', '#f08aa5']), {
                sides: 7,
                stretch: [2.5, 1.7, 2.5],
            });
        }
    }
}

/** Fallen leaves, most of them under the two trees. */
function putFallen(kit: Kit, eye: Eye, taken: Taken): void {
    const feet = treeFeet(eye, taken);
    const colors = ['#d9772b', '#c4511f', '#e8a535', '#9c4a22'];
    const leaves: Leaf[] = [];
    while (leaves.length < 1500) {
        const spread = (): number => kit.random() + kit.random() - 1;
        const [fx, fz] = kit.one(feet);
        const isUnder = kit.random() < 0.72;
        const x = isUnder ? fx + spread() * 250 : kit.between(-900, 1000);
        const z = isUnder ? fz + 60 + spread() * 230 : 430 - kit.random() ** 1.2 * 560;
        const isInHouse = (isPaved(x, z) && z < 20) || isTaken(taken, x, z);
        if (!isInHouse) {
            leaves.push({
                at: [x, groundAt(x, z) + (isPaved(x, z) ? 4.4 : kit.between(3.5, 6.5)), z],
                facing: [kit.between(-0.5, 0.5), 1, kit.between(-0.2, 0.7)],
                size: kit.between(4.6, 8),
                tone: kit.varied(kit.one(colors), 0.14),
            });
        }
    }
    kit.leaves('leaf', leaves);
}

/** Where the snowman stands: left before the house, or right before it and smaller, where a terrace takes his place. */
const SNOWMAN = {
    left: { x: -188, z: 236, size: 1 },
    before: { x: 122, z: 92, size: 0.7 },
} as const;

/** Puts the snowman around 0/0/0. */
function makeSnowman(kit: Kit): void {
    const snow = { of: 'snow', sides: 26 } as const;
    kit.ball(18, [0, 15, 0], SNOW, { ...snow, stretch: [1.04, 0.94, 1.04] });
    kit.ball(13.2, [0, 39.5, 0], SNOW, snow);
    kit.ball(9.8, [0, 58.5, 0], SNOW, snow);
    const coal = { of: 'satin', sides: 8 } as const;
    for (const [dx, up, out] of [
        [-3.2, 61.5, 8.8],
        [3.8, 61.5, 8.8],
        [0.6, 44, 12.4],
        [0.6, 37.5, 13],
        [0.6, 31, 11.6],
    ]) {
        kit.ball(1.5, [dx, up, out], '#20262f', coal);
    }
    kit.rod([0.3, 1.9], 13, [3, 58, 14], '#ee8a2c', { sides: 9, turn: [1.42, 0, -0.25] });
    kit.rod([11.6, 11.6], 1.6, [0, 66, 0], '#222b3d', { of: 'satin', sides: 24, turn: [0.05, 0, 0.07] });
    kit.rod([7.2, 6.8], 14, [0, 73.5, 0], '#222b3d', { of: 'satin', sides: 24, turn: [0.05, 0, 0.07] });
    kit.rod([7.4, 7.4], 3, [0, 68.8, 0], '#d5483a', { sides: 24, turn: [0.05, 0, 0.07] });
    kit.ring([9, 2.6], [0, 50.5, 0], '#d5483a', { turn: [Math.PI / 2 - 0.08, 0, 0] });
    kit.box([5.6, 17, 2.6], [5, 42, 12.6], '#c93f32', { soft: 0.9, turn: [-0.12, 0, 0.12] });
    for (const side of [-1, 1]) {
        kit.rod([0.9, 1.4], 27, [side * 23, 48, 0], '#5a4030', {
            of: 'wood',
            sides: 6,
            turn: [0, 0, -side * 0.98],
        });
        kit.rod([0.6, 0.9], 8, [side * 33, 57, 0], '#5a4030', { sides: 5, turn: [0, 0, -side * 0.2] });
    }
}

/** What the season brings into the garden. Under snow there is nothing of it but the snowman of the winter. */
export const seasonPart = partOf(
    'season',
    function* putSeason(
        kit: Kit,
        eye: Eye,
        { season, snow }: Pick<OutsideDescription, 'season' | 'snow'>,
        taken: Taken,
        snowman: keyof typeof SNOWMAN,
    ) {
        if (snow) {
            if (season === 'winter') {
                const { x, z, size } = SNOWMAN[snowman];
                kit.moved([x, snowAt(x, z) - 3, z], [0, 0, 0], () => makeSnowman(kit), size);
            }
            return;
        }
        if (season === 'spring') {
            putTulips(kit, taken);
        } else if (season === 'autumn') {
            putFallen(kit, eye, taken);
        } else if (season === 'summer') {
            putMeadow(kit, taken);
        }
        yield;
    },
);
