/**
 * The balcony of the flat, as the drawing has it (`BalconyRailing`, `Balcony`): its floor and its railing before the
 * window of the living room, a box of flowers at it, the string of lights between two posts, and the door that leads
 * onto it.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/balcony
 */
import type { Season } from '../../../season';
import { BALCONY_DEPTH } from '../../houseInSpace';
import { foliage } from '../kit/growth';
import type { Kit } from '../kit/Kit';
import type { Opening } from '../kit/outlines';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import type { Swag } from './outdoorLights';
import { putFrame, putSash, type Openness } from './sash';
import { tulip } from './season';

/** Where it is: from side to side, its floor and its handrail; its front is at `BALCONY_DEPTH`. */
const AT = { left: 124, right: 260, floor: 117, rail: 146 } as const;

/** Its door, beside the window of the living room and in the same room. */
export const BALCONY_DOOR: Opening = { left: 239, right: 254, bottom: 119, top: 190 };

/** How large its string of lights is built, against that of a terrace. */
export const BALCONY_STRING = 0.75;

/** The posts the string hangs on. */
const POSTS = { left: AT.left + 3, right: AT.right - 3, high: 170 } as const;

/** The swags of its string of lights. */
export const balconySwags: readonly Swag[] = [
    [
        [POSTS.left, POSTS.high - 3, BALCONY_DEPTH],
        [(POSTS.left + POSTS.right) / 2, POSTS.high - 3, BALCONY_DEPTH],
    ],
    [
        [(POSTS.left + POSTS.right) / 2, POSTS.high - 3, BALCONY_DEPTH],
        [POSTS.right, POSTS.high - 3, BALCONY_DEPTH],
    ],
];

/** The box of flowers at the railing. */
const BOX = { from: 136, to: 212, bottom: 128, high: 11, deep: 12 } as const;

function putFlowerBox(kit: Kit, season: Season | undefined, snow: boolean): void {
    if (!season || season === 'winter') {
        // As in the drawing: it is put away.
        return;
    }
    const { from, to, bottom, high, deep } = BOX;
    const [middle, z] = [(from + to) / 2, BALCONY_DEPTH + deep / 2 + 3];
    const top = bottom + high;
    kit.box([to - from, high, deep], [middle, bottom + high / 2, z], '#8a5a3c', { of: 'wood', soft: 1 });
    kit.box([to - from + 2, 2.4, deep + 2], [middle, top - 1, z], '#a06c49', { of: 'wood', soft: 0.7 });
    if (snow) {
        kit.put(blanket([to - from + 2, deep + 2, 6], 1, 4), [middle, top, z], SNOW, { of: 'snow' });
        return;
    }
    const places = Array.from({ length: 8 }, (_, index) => from + 6 + (index * (to - from - 12)) / 7);
    if (season === 'spring') {
        const colors = ['#e8483f', '#f2c230', '#e2557a', '#fff3e0'];
        kit.leaves(
            'leaf',
            places.flatMap((x, index) => tulip(kit, [x, top - 1, z], 11 + (index % 3) * 1.6, colors[index % 4])),
        );
        return;
    }
    const isSummer = season === 'summer';
    for (const [index, x] of places.entries()) {
        const colors = isSummer ? ['#4f8f3f', '#5f9d4a', '#3f7a34'] : ['#5f7a45', '#6f8a52', '#8a6a8e'];
        kit.leaves('leaf', foliage(kit, [x, top + 2, z + 1], 6.5, { count: 46, size: 4, colors }));
        const bloom = isSummer ? '#e2414f' : index % 2 ? '#b565a0' : '#d58bb8';
        for (let flower = 0; flower < 8; flower++) {
            kit.ball(
                kit.between(1.5, 2.3),
                [x + kit.between(-6, 6), top + kit.between(isSummer ? -1 : 3, 9), z + kit.between(1, 7)],
                kit.varied(bloom, 0.14),
                { sides: 8 },
            );
        }
    }
}

/** The balcony itself: it belongs to the house, whether a room is there or not. */
export const balconyPart = partOf(
    'balcony',
    function* putBalcony(
        kit: Kit,
        season: Season | undefined,
        snow: boolean,
        { frame, base }: Pick<Colors, 'frame' | 'base'>,
    ) {
        const { left, right, floor, rail } = AT;
        const [width, middle] = [right - left, (left + right) / 2];
        const front = BALCONY_DEPTH;
        kit.box([width, 5, front + 4], [middle, floor - 2.5, front / 2], base, { of: 'plaster', soft: 1 });
        const boards = 5;
        for (let board = 0; board < boards; board++) {
            const deep = (front - 3) / boards;
            kit.box(
                [width - 6, 1.6, deep - 0.8],
                [middle, floor + 0.6, (board + 0.5) * deep],
                kit.varied('#bd8f62', 0.1),
                {
                    of: 'wood',
                    soft: 0.4,
                },
            );
        }
        yield;
        const metal = { of: 'satin', soft: 1 } as const;
        for (const [y, thick] of [
            [rail - 2, 4.4],
            [floor + 4, 3],
        ]) {
            kit.box([width, thick, 4], [middle, y, front], frame, metal);
            for (const x of [left + 2, right - 2]) {
                kit.box([4, thick, front], [x, y, front / 2], frame, metal);
            }
        }
        const high = rail - floor - 5;
        for (let x = left + 3; x < right; x += 10.8) {
            kit.box([2.4, high, 2.4], [x, floor + 3 + high / 2, front], frame, { of: 'satin', soft: 0.4 });
        }
        for (let z = 8; z < front - 4; z += 10.8) {
            for (const x of [left + 2, right - 2]) {
                kit.box([2.4, high, 2.4], [x, floor + 3 + high / 2, z], frame, { of: 'satin', soft: 0.4 });
            }
        }
        yield;
        putFlowerBox(kit, season, snow);
        if (snow) {
            const lying = { of: 'snow' } as const;
            kit.put(blanket([width + 2, 7, 6], 1.4, 2), [middle, rail - 0.4, front], SNOW, lying);
            for (const x of [left + 2, right - 2]) {
                kit.put(blanket([6.6, front, 6], 1, x), [x, rail - 0.4, front / 2 - 1], SNOW, lying);
            }
            kit.put(blanket([width - 5, front - 3, 5], 0, 6), [middle, floor + 0.5, front / 2], SNOW, lying);
        }
        yield;
    },
);

/** The posts its string of lights hangs on; they are there with the lamp. */
export const balconyPostsPart = partOf('balconyPosts', function* putPosts(kit: Kit, { frame }: Pick<Colors, 'frame'>) {
    for (const x of [POSTS.left, POSTS.right]) {
        const high = POSTS.high - AT.floor;
        kit.rod([1.5, 1.7], high, [x, AT.floor + high / 2, BALCONY_DEPTH], frame, { of: 'satin', sides: 12 });
        kit.ball(2.4, [x, POSTS.high, BALCONY_DEPTH], frame, { of: 'satin', sides: 12 });
    }
    yield;
});

/** Its door; behind the glass is the living room. */
export const balconyDoorPart = partOf(
    'balconyDoor',
    function* putDoor(kit: Kit, open: Openness, glass: Glass, { frame: color }: Pick<Colors, 'frame'>) {
        const { left, right, bottom, top } = BALCONY_DOOR;
        putFrame(
            kit,
            { left: left - 4, right: right + 4, bottom: bottom - 2, top: top + 5 },
            { wide: 4.4, thick: 4, depth: 1.2, color },
        );
        putSash(
            kit,
            {
                shape: { panes: 1, make: 'narrow' },
                window: BALCONY_DOOR,
                isLit: false,
                color,
                glass,
                beside: { left: 0, right: 1000 },
            },
            open,
            -7,
            0,
        );
        yield;
    },
);
