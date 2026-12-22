/**
 * The house from behind, as the drawing of the garden has it (`HouseWall`): its corner with the door to the place before
 * it. A house has its roof there, a flat more of the wall.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/houseBehind
 * @remarks
 * Built around the foot of its corner, the front at the depth 0: it reaches to the left and to the back.
 */
import type { Kit } from '../kit/Kit';
import { AMBER, putGlow } from '../kit/glow';
import { around, strip, trimmed, type Opening, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import type { WindowLamp } from '../look/lampLight';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putInterior } from './interior';
import { putFrame, putPane, type Openness } from './sash';

/** How far it reaches to the left and to the back, how high its eaves are and where its ridge is. */
const BODY = { left: -1300, deep: 340, eaves: 288, ridge: -640, base: 27 } as const;

/** How high the wall of a flat goes on. */
const FLATS = 1700;

/** How steep its roof is. */
const SLOPE = Math.atan(0.52);
const RIDGE = BODY.eaves - BODY.ridge * 0.52;

/** How far the roof reaches out over the walls, and how thick it is. */
const ROOF = { beyond: 34, front: 36, back: 18, thick: 9, light: 1.35 } as const;

/** The door to the place before it, in its frame. */
export const DOOR_BEHIND: Opening = { left: -134, right: -24, bottom: 10, top: 175 };

/** How wide the bars of the door are, and how far behind the wall its leaves are. */
const BARS = { frame: 6, leaf: 5, depth: -5 } as const;

const outlineTo = (top: number): Outline => [
    [BODY.left, 0],
    [0, 0],
    [0, top],
    [BODY.left, top],
];

/** The front of a house: its wall goes up to the slope of the roof. */
const GABLE: Outline = [
    [BODY.left, 0],
    [0, 0],
    [0, BODY.eaves],
    [BODY.ridge, RIDGE],
    [BODY.left, RIDGE + (BODY.left - BODY.ridge) * 0.52],
];

/** The walls of boards on their base. */
export const wallsBehindPart = partOf(
    'wallsBehind',
    function* putWalls(kit: Kit, isFlat: boolean, { wood, base }: Pick<Colors, 'wood' | 'base'>) {
        const front = isFlat ? outlineTo(FLATS) : GABLE;
        const high = isFlat ? FLATS : BODY.eaves;
        const dark = times(toneOf(wood), 0.55);
        kit.wall(front, [DOOR_BEHIND], { front: -4, thick: 12 }, dark, { of: 'plaster' });
        kit.box([12, high, BODY.deep], [-10, high / 2, -BODY.deep / 2 - 4], dark, { of: 'plaster', soft: 0 });
        yield;
        const [wide, joint] = [19, 1.7];
        const hole = trimmed(DOOR_BEHIND);
        for (let right = 0; right > BODY.left; right -= wide) {
            const color = kit.varied(wood, 0.1);
            for (const piece of around(strip(front, right - wide + joint, right), [hole])) {
                kit.put(slab(piece, 5), [0, 0, 1], color, { of: 'wood' });
            }
        }
        yield;
        for (let z = -1; z > -BODY.deep; z -= wide) {
            kit.box([5, high, wide - joint], [-1.5, high / 2, z - wide / 2], kit.varied(wood, 0.1), {
                of: 'wood',
                soft: 0.6,
            });
        }
        // The board at the corner.
        kit.box([9, high, 9], [-1.6, high / 2, -1.4], times(kit.varied(wood, 0.02), 0.86), { of: 'wood', soft: 1.2 });
        const stone = { of: 'plaster', soft: 1.4 } as const;
        const { left, right } = DOOR_BEHIND;
        for (const [from, to] of [
            [BODY.left, left],
            [right, 7],
        ]) {
            kit.box([to - from, BODY.base, 14], [(from + to) / 2, BODY.base / 2, 0], base, stone);
        }
        kit.box([14, BODY.base, BODY.deep], [0, BODY.base / 2, -BODY.deep / 2], base, stone);
    },
);

/** The side of the roof that is seen, with its board and its gutter. */
export const roofBehindPart = partOf(
    'roofBehind',
    function* putRoof(kit: Kit, snow: boolean, { roof, wood }: Pick<Colors, 'roof' | 'wood'>) {
        const length = (ROOF.beyond - BODY.ridge) / Math.cos(SLOPE);
        const whole = BODY.deep + ROOF.front + ROOF.back;
        const centre = (ROOF.front - ROOF.back - BODY.deep) / 2;
        const on = (down: number, above: number): readonly [number, number] => [
            BODY.ridge + down * Math.cos(SLOPE) + above * Math.sin(SLOPE),
            RIDGE + 4 - down * Math.sin(SLOPE) + above * Math.cos(SLOPE),
        ];
        const turn = [0, 0, -SLOPE] as const;
        const [x, y] = on(length / 2, 0);
        kit.box([length, ROOF.thick, whole - 2], [x, y, centre], wood, { of: 'wood', soft: 0, turn });
        const [rows, columns] = [32, 18];
        const [down, across] = [length / rows, whole / columns];
        for (let row = 0; row < rows; row++) {
            const [tx, ty] = on((row + 0.5) * down, ROOF.thick / 2 + 2.6);
            for (let column = 0; column < columns; column++) {
                kit.box(
                    [down * 1.22, 3.4, across - 1],
                    [tx, ty, ROOF.front - (column + 0.5) * across],
                    times(kit.varied(roof, 0.13), ROOF.light),
                    { of: 'tile', soft: 1.3, turn: [0, 0, -SLOPE + 0.07] },
                );
            }
            if (row % 8 === 7) {
                yield;
            }
        }
        const [bx, by] = on(length / 2 + 1, 1);
        kit.box([length + 6, 17, 4], [bx, by, ROOF.front + 1], times(toneOf(roof), ROOF.light), {
            of: 'satin',
            soft: 1.2,
            turn,
        });
        const metal = { of: 'metal', sides: 14 } as const;
        const [gx, gy] = on(length + 5, -3);
        kit.rod([5.4, 5.4], whole, [gx, gy, centre], '#8d959e', { ...metal, turn: [Math.PI / 2, 0, 0] });
        // The pipe that leads down from it.
        kit.rod([3.4, 3.4], 40, [16, gy - 12, -1], '#8d959e', { ...metal, turn: [0, 0, -1.05] });
        kit.rod([3.4, 3.4], gy - 22, [4.6, (gy - 22) / 2, 5], '#8d959e', metal);
        if (snow) {
            const [sx, sy] = on(length / 2 + 4, ROOF.thick / 2 + 3);
            kit.put(blanket([length + 20, whole + 20, 15], 9, 3), [sx, sy, centre], SNOW, { of: 'snow', turn });
        }
        yield;
    },
);

/**
 * The door: two leaves of glass, the right one of which swings out; tilted it leans into the open. Its room is as bright
 * as the place before it, as in the drawing.
 */
export const doorBehindPart = partOf(
    'doorBehind',
    function* putDoor(
        kit: Kit,
        open: Openness,
        isLit: boolean,
        glass: Glass,
        { frame }: Pick<Colors, 'frame'>,
        snow: boolean,
    ) {
        const { left, right, bottom, top } = DOOR_BEHIND;
        putInterior(
            kit,
            'living',
            DOOR_BEHIND,
            isLit,
            -12,
            { left: BODY.left, right: -16 },
            { glass, christmas: false },
        );
        yield;
        putFrame(kit, DOOR_BEHIND, { wide: BARS.frame, thick: 15, depth: 0, color: frame });
        const inner = {
            left: left + BARS.frame,
            right: right - BARS.frame,
            bottom: bottom + BARS.frame,
            top: top - BARS.frame,
        };
        const middle = (left + right) / 2;
        const leaf = (from: number, to: number, depth: number, before: 'lit' | 'dark' | 'wall'): void => {
            const whole = { ...inner, left: from, right: to };
            putFrame(kit, whole, { wide: BARS.leaf, thick: 5, depth, color: frame });
            const pane = {
                left: from + BARS.leaf,
                right: to - BARS.leaf,
                bottom: inner.bottom + BARS.leaf,
                top: inner.top - BARS.leaf,
            };
            putPane(kit, pane, depth - 0.6, before, glass);
        };
        const before = isLit ? 'lit' : 'dark';
        leaf(inner.left, middle, BARS.depth, before);
        if (open === 'closed') {
            leaf(middle, inner.right, BARS.depth, before);
        } else if (open === 'open') {
            kit.hinged([right - 2, 0, 9], [0, 2.52, 0], () => leaf(middle, inner.right, 9, 'wall'));
        } else {
            kit.box([inner.right - middle, 26, 1], [(middle + inner.right) / 2, inner.top - 13, -8], '#101c2e', {
                of: 'shining',
                soft: 0,
            });
            kit.hinged([0, inner.bottom, 6], [0.2, 0, 0], () => leaf(middle, inner.right, 6, before));
        }
        kit.box([2.4, 13, 4], [middle - 4, bottom + 78, BARS.depth + 5], '#aeb8c2', { of: 'metal', soft: 0.8 });
        // The sill of stone.
        kit.box([right - left + 8, 5, 20], [middle, bottom - 3, 5], '#b8b2a6', { of: 'plaster', soft: 1.2 });
        if (isLit) {
            putGlow(kit, [middle, (bottom + top) / 2, 12], 150, AMBER, 0.22);
        }
        if (snow) {
            kit.put(blanket([right - left + 8, 9, 5], 1, 2), [middle, bottom - 1, 11], SNOW, { of: 'snow' });
        }
        yield;
    },
);

/** What shines out of the door. */
export const lightBehindDoor: WindowLamp = {
    opening: DOOR_BEHIND,
    depth: BARS.depth,
    from: [(DOOR_BEHIND.left + DOOR_BEHIND.right) / 2, DOOR_BEHIND.top + 26, -74],
    panes: 2,
};
