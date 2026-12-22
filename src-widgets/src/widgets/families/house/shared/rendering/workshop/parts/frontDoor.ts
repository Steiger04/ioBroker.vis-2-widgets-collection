/**
 * The front door of a house of its own, with its wreath and its steps, as the drawing has it (`FrontDoor`), and the gleam
 * of its lock while that is open.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/frontDoor
 */
import type { BuildingPlan } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { shape } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';

/** The leaf and the frame around it. */
const LEAF = { width: 58, frame: 7, depth: -7 } as const;

/** Where the lock is on the leaf: to the right of its middle, and up its height. */
const LOCK = { beside: 22.5, up: 0.46 } as const;

/** The door in its opening. */
export const frontDoorPart = partOf(
    'frontDoor',
    function* putFrontDoor(
        kit: Kit,
        door: BuildingPlan['door'] & { readonly height: number },
        snow: boolean,
        colors: Pick<Colors, 'door' | 'frame' | 'base' | 'wreath' | 'berry'>,
    ) {
        const { x, height } = door;
        const sill = -door.y;
        const top = sill + height;
        const frame = { of: 'satin', soft: 1 } as const;
        for (const side of [-1, 1]) {
            kit.box(
                [LEAF.frame, height + LEAF.frame, 17],
                [x + side * 32.5, sill + (height + 7) / 2, -4],
                colors.frame,
                frame,
            );
        }
        kit.box([72, LEAF.frame, 17], [x, top + 3.5, -4], colors.frame, frame);
        const { depth } = LEAF;
        kit.box([LEAF.width, height, 6], [x, sill + height / 2, depth], colors.door, { of: 'satin', soft: 0.6 });
        // A raised field below, and one above behind the wreath, each in a frame of its own.
        const field = (from: number, to: number): void => {
            const [y, high] = [sill + (from + to) / 2, to - from];
            const front = depth + 3;
            for (const side of [-1, 1]) {
                kit.box([2.4, high, 2.6], [x + side * 21, y, front], colors.door, { of: 'satin', soft: 0.9 });
                kit.box([44, 2.4, 2.6], [x, y + (side * high) / 2, front], colors.door, { of: 'satin', soft: 0.9 });
            }
            kit.box([34, high - 9, 3], [x, y, front], colors.door, { of: 'satin', soft: 1.4 });
        };
        field(8, height - 52);
        field(height - 44, height - 8);
        // The knob on its plate.
        const [kx, ky] = [x + LOCK.beside, sill + height * LOCK.up];
        kit.box([5, 15, 1.4], [kx, ky, depth + 4], '#d9c08a', { of: 'metal', soft: 0.5 });
        kit.ball(3.3, [kx, ky + 1, depth + 8], '#ecd49a', { of: 'metal' });
        yield;
        // The wreath: twigs around a ring.
        const middle = [x, top - 26, depth + 8] as const;
        kit.ring([15, 3.6], middle, colors.wreath);
        kit.leaves(
            'leaf',
            Array.from({ length: 190 }, () => {
                const way = kit.random() * Math.PI * 2;
                const around = kit.random() * Math.PI * 2;
                const out = 15 + Math.cos(around) * 4.4;
                const facing = [
                    Math.cos(way) * Math.cos(around),
                    Math.sin(way) * Math.cos(around),
                    0.4 + Math.sin(around),
                ] as const;
                return {
                    at: [
                        middle[0] + Math.cos(way) * out,
                        middle[1] + Math.sin(way) * out,
                        middle[2] + Math.sin(around) * 4,
                    ],
                    facing,
                    size: kit.between(3.6, 6),
                    tone: kit.varied(colors.wreath, 0.22),
                } as const;
            }),
        );
        for (const [dx, dy] of [
            [0, -15],
            [-5, -13.6],
            [5, -13.6],
        ]) {
            kit.ball(3.3, [middle[0] + dx, middle[1] + dy, middle[2] + 5], colors.berry, { of: 'satin' });
        }
        yield;
        // Two steps up to the sill.
        kit.box([82, 9, 34], [x, sill - 4.5, 15], colors.base, { of: 'plaster', soft: 1.6 });
        kit.box([102, 9, 58], [x, sill - 13.5, 27], colors.base, { of: 'plaster', soft: 1.6 });
        if (snow) {
            const lying = { of: 'snow' } as const;
            kit.put(blanket([84, 36, 5], 1.5, 1), [x, sill - 0.4, 15], SNOW, lying);
            kit.put(blanket([104, 60, 5], 1.5, 2), [x, sill - 9.4, 27], SNOW, lying);
        } else {
            kit.box([46, 1.6, 17], [x, sill + 0.8, 17], '#7a5a42', { of: 'wood', soft: 0.6 });
        }
    },
);

/** The gleam around a lock that is open: a ring of light, and what shines beyond it. */
export const lockGleamPart = partOf(
    'lockGleam',
    function* putLockGleam(kit: Kit, door: BuildingPlan['door'] & { readonly height: number }) {
        const at = [door.x + LOCK.beside, -door.y + door.height * LOCK.up + 1, LEAF.depth + 12] as const;
        const [red, green, blue] = toneOf('#ffc56b');
        kit.put(
            shape('sheet', 40, 40, 20, 20),
            at,
            ({ x, y }) => {
                const out = Math.hypot(x - at[0], y - at[1]) / 20;
                return [red * 1.3, green * 1.3, blue * 1.3, 0.85 * Math.max(0, 1 - out) ** 1.5];
            },
            { of: 'pane' },
        );
        kit.ring([7.6, 1.9], at, times(toneOf('#ffdf9a'), 1.5), { of: 'shining', sides: 32 });
        yield;
    },
);
