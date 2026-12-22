/**
 * What the summer brings into the garden, as the drawing has it (`InGarden`, `BesideDoor`): flowers in the grass, a pot of
 * red ones beside the front door, and a parasol with a deckchair.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/summer
 */
import type { Kit, Three } from '../kit/Kit';
import { foliage } from '../kit/growth';
import { partOf } from '../scenes/scene';
import { groundAt, isPaved } from './land';

/** The parasol: where its foot stands and how high it is; and the colours of its panels. */
const PARASOL = { foot: [-352, 0, 118], high: 128, wide: 68, panels: ['#f7f1e4', '#e2574c'], sides: 8 } as const;

function putParasol(kit: Kit): void {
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
}

/** Puts the pot beside the door. */
function putPot(kit: Kit, [x, y, z]: Three): void {
    kit.rod([11.5, 8], 19, [x, y + 9.5, z], '#b5653c', { sides: 24 });
    kit.rod([13, 13], 5, [x, y + 19, z], '#bf6e44', { sides: 24 });
    kit.leaves(
        'leaf',
        foliage(kit, [x, y + 27, z], 13, { count: 260, size: 5, colors: ['#4f8f3f', '#5f9d4a', '#3f7a34'] }),
    );
    for (let flower = 0; flower < 26; flower++) {
        const way = flower * 2.4;
        const up = kit.between(0.05, 1);
        const out = Math.sqrt(1 - up * up) * 14;
        kit.ball(
            2.5,
            [x + Math.cos(way) * out, y + 27 + up * 13, z + Math.sin(way) * out],
            kit.varied('#e2414f', 0.15),
            {
                sides: 8,
            },
        );
    }
}

/** What summer brings. */
export const summerPart = partOf('summer', function* putSummer(kit: Kit, besideDoor: { readonly x: number }) {
    for (let flower = 0; flower < 420; flower++) {
        const x = kit.between(-900, 1000);
        const z = 430 - kit.random() ** 1.3 * 700;
        if (!isPaved(x, z)) {
            kit.ball(1, [x, groundAt(x, z) + 6, z], kit.one(['#ffffff', '#ffd94a', '#ffffff', '#f08aa5']), {
                sides: 7,
                stretch: [2.5, 1.7, 2.5],
            });
        }
    }
    yield;
    putPot(kit, [besideDoor.x + 2, 0, 42]);
    yield;
    putParasol(kit);
});
