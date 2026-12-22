/**
 * The balcony of a flat from the door, as the drawing of the garden has it: its boards, the railing at their end and the
 * string of lights above that.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/balconyFloor
 */
import type { Kit, Three } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import type { Swag } from './outdoorLights';

/** Its floor: from where to where, and where it ends at the back; its railing: how high, and how far its bars are apart. */
const FLOOR = { left: -430, right: 1500, back: -338, front: 420 } as const;
const RAIL = { high: 103, bar: 26.5, thick: 5 } as const;

/** Where the string hangs: how high, and how far its posts are apart. */
const HOOKS = { high: 206, first: -426, apart: 334, swags: 6 } as const;

/** How large the string is built, against that of a terrace. */
export const BALCONY_LIGHTS = 1.75;

/** The swags of the string. */
export const swagsAbove: readonly Swag[] = Array.from({ length: HOOKS.swags }, (_, index): Swag => {
    const hook = (at: number): Three => [HOOKS.first + at * HOOKS.apart, HOOKS.high, FLOOR.back];
    return [hook(index), hook(index + 1)];
});

/** The boards, along the wall; and what lies on them. */
export const balconyFloorPart = partOf('balconyFloor', function* putFloor(kit: Kit, snow: boolean, wood: string) {
    const { left, right, back, front } = FLOOR;
    const deep = 36;
    for (let z = back; z < front; z += deep) {
        // Of several pieces, laid with the joints apart.
        for (let from = left - 700 - kit.between(0, 600); from < right;) {
            const long = kit.between(620, 980);
            kit.box([long - 0.7, 6, deep - 2.4], [from + long / 2, -3, z + deep / 2], kit.varied(wood, 0.09), {
                of: 'boards',
                soft: 1,
            });
            from += long;
        }
        yield;
    }
    kit.box([right - left + 800, 4, front - back], [(left + right) / 2 - 400, -7, (front + back) / 2], '#4d3626', {
        soft: 0,
    });
    if (snow) {
        kit.put(
            blanket([right - left + 800, front - back, 7], 0, 3),
            [(left + right) / 2 - 400, -0.5, (front + back) / 2],
            '#dfe8f4',
            { of: 'snow' },
        );
    }
});

/** The railing. */
export const railingPart = partOf(
    'balconyRailing',
    function* putRailing(kit: Kit, snow: boolean, { frame }: Pick<Colors, 'frame'>) {
        const { left, right, back } = FLOOR;
        const { high, bar, thick } = RAIL;
        const metal = { of: 'satin', soft: 1.6 } as const;
        const [middle, wide] = [(left + right) / 2, right - left];
        kit.box([wide, 8, 9], [middle, high - 4, back], frame, metal);
        kit.box([wide, 5.5, 6], [middle, 12, back], frame, metal);
        for (let x = left + 16; x < right; x += bar) {
            kit.box([thick, high - 18, thick], [x, 12 + (high - 18) / 2, back], frame, { of: 'satin', soft: 0.8 });
        }
        yield;
        if (snow) {
            kit.put(blanket([wide, 12, 10], 2, 1), [middle, high - 0.6, back], SNOW, { of: 'snow' });
        }
    },
);

/** The posts the string of lights hangs on; they are there with the lamp. */
export const balconyHooksPart = partOf('balconyHooks', function* putHooks(kit: Kit, { frame }: Pick<Colors, 'frame'>) {
    for (let post = 1; post <= HOOKS.swags; post++) {
        const x = HOOKS.first + post * HOOKS.apart;
        kit.rod([2.6, 3], HOOKS.high + 6, [x, (HOOKS.high + 6) / 2, FLOOR.back], frame, { of: 'satin', sides: 14 });
        kit.ball(4.2, [x, HOOKS.high + 7, FLOOR.back], frame, { of: 'satin', sides: 14 });
    }
    yield;
});
