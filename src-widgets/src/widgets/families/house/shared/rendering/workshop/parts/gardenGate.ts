/**
 * The gate in the fence of the garden, as the drawing has it (`GardenPlace`): between two posts, and its leaf says how
 * open it is.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/gardenGate
 */
import type { GardenGround } from '../../outdoorsInSpace';
import type { Kit } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { putRod } from '../kit/ways';
import { partOf } from '../scenes/scene';
import type { Openness } from './sash';

/** How far the leaf has swung about its post, towards the eye (radians). */
const SWUNG: Readonly<Record<Openness, number>> = { closed: 0, tilted: -0.62, open: -2.35 };

const PICKETS = 6;

/** The gate. */
export const gardenGatePart = partOf(
    'gardenGate',
    function* putGate(kit: Kit, { at: [x, z], wide, high }: GardenGround['gate'], open: Openness, snow: boolean) {
        const wood = { of: 'wood', soft: 0.7 } as const;
        for (const post of [x - 4, x + wide + 4]) {
            kit.box([6, high + 8, 6], [post, (high + 8) / 2, z], '#8a5f3d', wood);
            kit.rod([0.4, 4.6], 4, [post, high + 10, z], '#74502f', { sides: 4, turn: [0, Math.PI / 4, 0] });
            if (snow) {
                kit.put(blanket([8, 8, 6], 0.8, post), [post, high + 9, z], SNOW, { of: 'snow' });
            }
        }
        kit.hinged([x, 0, z], [0, SWUNG[open], 0], () => {
            const paint = '#f3ecdd';
            for (const y of [10, high - 9]) {
                kit.box([wide, 4, 2], [x + wide / 2, y, z - 1.6], paint, { soft: 0.5 });
            }
            putRod(kit, [x + 2, 10, z - 1.6], [x + wide - 2, high - 9, z - 1.6], 1.4, paint, { sides: 6 });
            for (let picket = 0; picket < PICKETS; picket++) {
                const at = x + ((picket + 0.5) / PICKETS) * wide;
                kit.box([4, high - 6, 1.8], [at, (high - 6) / 2 + 3, z], paint, { soft: 0.6 });
                kit.rod([0.3, 2.7], 4, [at, high - 1, z], paint, {
                    sides: 4,
                    turn: [0, Math.PI / 4, 0],
                    stretch: [1, 1, 0.5],
                });
            }
        });
        yield;
    },
);
