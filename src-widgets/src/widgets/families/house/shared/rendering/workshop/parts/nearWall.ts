/**
 * The wall around the front door from near: its boards, the window beside the door and the lamp, as the drawing of the
 * door has them.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/nearWall
 * @remarks
 * Measures are units of the scene, `NEARER` for one of the drawing.
 */
import type { Kit, Paint, Three } from '../kit/Kit';
import { AMBER, putGlow } from '../kit/glow';
import type { Opening } from '../kit/outlines';
import { shape } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { mixed, times, toneOf } from '../kit/tones';
import type { Surface } from '../kit/surfaces';
import type { Colors } from '../look/colors';
import type { Bulb, WindowLamp } from '../look/lampLight';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putInterior } from './interior';
import { DOORWAY, GROUND } from './nearDoor';
import { putPane } from './sash';

/** The glass of the window beside the door, in units of the drawing: so its room is as large as that of a house. */
const PANE: Opening = { left: -104, right: -70, bottom: 36, top: 150 };

/** The frame around it. */
const FRAME = 5;

/** How far the wall reaches to each side and upwards: beyond every box. */
const REACH = 2400;

/** A board: how high it is, how far it leans out at its foot, and how wide the joint is. */
const BOARD = { high: 55, lean: 0.055, joint: 2.4 } as const;

const grown = ({ left, right, bottom, top }: Opening, by: number, scale: number): Opening => ({
    left: (left - by) * scale,
    right: (right + by) * scale,
    bottom: (bottom - by) * scale,
    top: (top + by) * scale,
});

/** The boards of the wall, each lapped over the one below it. */
export const nearWallPart = partOf(
    'nearWall',
    function* putNearWall(kit: Kit, scale: number, { wall, base }: Pick<Colors, 'wall' | 'base'>) {
        const openings = [DOORWAY, grown(PANE, FRAME * 0.8, scale)];
        const whole: Opening = { left: -REACH, right: REACH, bottom: GROUND, top: REACH };
        const outline = [
            [whole.left, whole.bottom],
            [whole.right, whole.bottom],
            [whole.right, whole.top],
            [whole.left, whole.top],
        ] as const;
        // What is seen in the joints, and what keeps the light out.
        kit.wall(outline, openings, { front: -7, thick: 30 }, times(toneOf(wall), 0.5), { of: 'plaster' });
        yield;
        for (let foot = -8; foot < REACH; foot += BOARD.high) {
            const top = foot + BOARD.high - BOARD.joint;
            const board = [
                [-REACH, foot],
                [REACH, foot],
                [REACH, top],
                [-REACH, top],
            ] as const;
            // Whole where nothing is cut out of it.
            const cut = openings.filter(opening => opening.bottom < top && opening.top > foot);
            kit.hinged([0, foot, 0], [-BOARD.lean, 0, 0], () =>
                kit.wall(board, cut, { front: 1, thick: 6 }, kit.varied(wall, 0.025), { of: 'boards' }),
            );
            yield;
        }
        // The base, below the boards.
        for (const [from, to] of [
            [-REACH, DOORWAY.left],
            [DOORWAY.right, REACH],
        ]) {
            kit.box([to - from, 38, 14], [(from + to) / 2, GROUND + 18, -2], base, { of: 'plaster', soft: 1.5 });
        }
    },
);

/** The window beside the door, and the hall behind it. */
export const nearWindowPart = partOf(
    'nearWindow',
    function* putNearWindow(
        kit: Kit,
        scale: number,
        isLit: boolean,
        glass: Glass,
        { frame }: Pick<Colors, 'frame'>,
        snow: boolean,
    ) {
        kit.moved(
            [0, 0, 0],
            [0, 0, 0],
            () => {
                putInterior(kit, 'hall', PANE, isLit, -8, { left: -150, right: -44 }, { glass, christmas: false });
                if (isLit) {
                    // The light hangs in the room: a lit window is the brightest thing there is.
                    const [warm, { left, right, top, bottom }] = [toneOf('#ffdf9c'), PANE];
                    kit.put(
                        shape('sheet', right - left, top - bottom, 4, 14),
                        [(left + right) / 2, (top + bottom) / 2, -7],
                        ({ y }) => {
                            const share = (y - bottom) / (top - bottom);
                            return [warm[0] * 1.5, warm[1] * 1.5, warm[2] * 1.5, 0.12 + 0.3 * share];
                        },
                        { of: 'pane' },
                    );
                }
                putPane(kit, PANE, -5.4, isLit ? 'lit' : 'dark', glass);
            },
            scale,
        );
        yield;
        if (isLit) {
            const [x, y] = [((PANE.left + PANE.right) / 2) * scale, ((PANE.bottom + PANE.top) / 2) * scale];
            putGlow(kit, [x, y, 24], 235, AMBER, 0.34);
        }
        const inner = grown(PANE, 0, scale);
        const outer = grown(PANE, FRAME, scale);
        const [x, y] = [(inner.left + inner.right) / 2, (inner.bottom + inner.top) / 2];
        const [wide, high] = [inner.right - inner.left, inner.top - inner.bottom];
        const satin = { of: 'satin', soft: 2 } as const;
        const thick = FRAME * scale;
        for (const side of [-1, 1]) {
            kit.box([thick, outer.top - outer.bottom, 40], [x + (side * (wide + thick)) / 2, y, -11], frame, satin);
            kit.box([wide, thick, 40], [x, y + (side * (high + thick)) / 2, -11], frame, satin);
            // The sash inside of it.
            kit.box([6, high, 9], [x + side * (wide / 2 - 3), y, -13], frame, { of: 'satin', soft: 1.4 });
            kit.box([wide, 6, 9], [x, y + side * (high / 2 - 3), -13], frame, { of: 'satin', soft: 1.4 });
        }
        kit.box([7, high, 8], [x, y, -12.6], frame, { of: 'satin', soft: 2.2 });
        kit.box([wide, 7, 8], [x, inner.top - 38 * scale, -12.6], frame, { of: 'satin', soft: 2.2 });
        kit.box([wide + 2 * thick + 14, 8, 34], [x, outer.bottom - 3, 6], frame, satin);
        if (snow) {
            kit.put(blanket([wide + 2 * thick + 12, 24, 9], 2.5, 4), [x, outer.bottom + 0.6, 12], SNOW, { of: 'snow' });
        }
    },
);

/** The lamp in the hall, as far as it shines out of the window; in units of the drawing. */
export const nearWindowLight: WindowLamp = { opening: PANE, depth: 0, from: [-82, 146, -34], panes: 2 };

/** The lamp on the wall: the middle of its glass, how high that is, and how wide at its top and at its foot. */
const LANTERN = { at: [155, 303, 36] as Three, high: 58, top: 21, foot: 15 } as const;

type Quad = readonly [Three, Three, Three, Three];

/** Four sides that lean, from a square to another. */
function putTapered(
    kit: Kit,
    [x, , z]: Three,
    [low, high]: readonly [number, number],
    [foot, top]: readonly [number, number],
    paint: Paint,
    of: Surface,
): void {
    for (let side = 0; side < 4; side++) {
        const way = (side * Math.PI) / 2;
        const at = (across: number, half: number, y: number): Three => [
            x + Math.sin(way) * half + Math.cos(way) * across * half,
            y,
            z + Math.cos(way) * half - Math.sin(way) * across * half,
        ];
        const [a, b, c, d]: Quad = [at(-1, foot, low), at(1, foot, low), at(1, top, high), at(-1, top, high)];
        kit.panel([a, b, c], paint, of);
        kit.panel([a, c, d], paint, of);
    }
}

/** The lamp on the wall. */
export const nearLampPart = partOf('nearLamp', function* putNearLamp(kit: Kit, isLit: boolean, snow: boolean) {
    const { at, high, top, foot } = LANTERN;
    const [x, y, z] = at;
    // Lit it throws no shadow of the moon into its own light.
    const of = isLit ? 'shining' : 'satin';
    const tone = toneOf('#1d2b45');
    const metal: Paint = isLit ? (_, facing) => times(tone, 0.75 + 0.5 * facing.y + 0.35 * facing.x) : tone;
    const dark = { of, soft: 1 } as const;
    const [low, up] = [y - high / 2, y + high / 2];
    // The plate on the wall and the arm that holds the lamp.
    kit.box([22, 60, 5], [x, y + 8, 5], metal, { of, soft: 2 });
    kit.box([6, 6, z], [x, up + 14, z / 2], metal, dark);
    kit.box([5, 5, z * 0.8], [x, up - 12, z * 0.36], metal, { ...dark, turn: [-0.7, 0, 0] });
    yield;
    // The roof with its knob, the floor, and the bars at the corners.
    putTapered(kit, at, [up, up + 16], [top + 6, 5], metal, of);
    kit.box([2 * top + 12, 3.4, 2 * top + 12], [x, up, z], metal, dark);
    kit.ball(5, [x, up + 19, z], metal, { of, sides: 16 });
    kit.box([2 * foot + 5, 4, 2 * foot + 5], [x, low - 1, z], metal, dark);
    const slant = Math.atan((top - foot) / high);
    for (const [right, front] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
    ]) {
        const middle = (top + foot) / 2;
        kit.box([3.4, high, 3.4], [x + right * middle, y, z + front * middle], metal, {
            ...dark,
            turn: [front * slant, 0, -right * slant],
        });
    }
    yield;
    const [heart, edge] = [times(toneOf('#fff3d6'), 3.4), times(toneOf('#ffc768'), 2)];
    if (isLit) {
        putTapered(
            kit,
            at,
            [low + 1, up - 1],
            [foot - 0.8, top - 0.8],
            corner => {
                const far = Math.hypot(corner.x - x, (corner.y - y) * 0.9) / (high / 2);
                return mixed(heart, edge, Math.min(1, far));
            },
            'shining',
        );
        // Behind the lamp, so its bars stand out before it.
        putGlow(kit, [x, y, 14], 165, AMBER, 0.5);
        kit.ball(9, [x, y - 2, z + foot - 4], heart, { of: 'shining', stretch: [0.8, 1.5, 0.8] });
    } else {
        kit.rod([3.4, 4], 24, [x, y - 14, z], '#efe6d2', { sides: 16 });
        const [red, green, blue] = toneOf('#8fa9c4');
        putTapered(kit, at, [low + 1, up - 1], [foot - 0.8, top - 0.8], [red, green, blue, 0.42], 'pane');
    }
    if (snow) {
        kit.put(blanket([2 * top + 10, 2 * top + 10, 17], 1.5, 6), [x, up + 2, z], SNOW, { of: 'snow' });
    }
});

/**
 * The light of the lamp on the wall. What it throws down its glass is a light of its own, so the way to the door is as
 * bright as in the drawing and the wall around the lamp is not white.
 *
 * @param scale - How many units of the scene are one of the lamps.
 * @returns It.
 */
export const nearLampLight = (scale: number): readonly Bulb[] => {
    const [x, y, z] = LANTERN.at;
    return [
        { at: [x / scale, y / scale, z / scale + 4], power: 1, reach: 2.7 },
        { at: [18, 34, 66], power: 0.42, reach: 1.9 },
    ];
};
