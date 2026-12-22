/**
 * The window of a room from near: the wall of boards it is in, its frame, its sill and its leaves, as the drawing of the
 * widget „Raum“ has them.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/nearWindow
 * @remarks
 * Measures are units of the drawing, the sill at the height 0; the scene is `ROOM_NEARER` times as large. How open the
 * window is has to be read where it is no larger than a thumb: its leaves swing out as wide as at the house (`sash`).
 */
import { ROOM_NEARER, ROOM_WINDOW } from '../../roomInSpace';
import type { Tone } from '../kit/heap';
import type { Kit, Paint, Three } from '../kit/Kit';
import { openingOf, outlineOf, type Opening } from '../kit/outlines';
import { blanket, net, SNOW } from '../kit/snow';
import { lit, mixed, times, toneOf } from '../kit/tones';
import type { WindowLamp } from '../look/lampLight';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putFrame, putPane, type Openness } from './sash';

/** The opening of the window. */
export const NEAR_WINDOW: Opening = openingOf({ x: 0, y: -ROOM_WINDOW.height, ...ROOM_WINDOW });

/** The panes that stand beside each other, each in a leaf of its own. */
const LEAVES = 2;

/** The frame around the window; and how far behind the front of the wall the closed leaves are. */
const FRAME = { wide: 5, before: 2.4, sash: -5 } as const;

/** The depth the room begins at. */
export const NEAR_ROOM_FRONT = FRAME.sash - 4;

/** How far the wall reaches beyond the window: out of every box. */
const REACH = 420;

/** A board of the wall: as high as the drawing has it, how thick, how far it leans out at its foot. */
const BOARD = { high: 13, thick: 2.2, lean: 0.13, joint: 0.7 } as const;

const { left: LEFT, right: RIGHT, bottom: BOTTOM, top: TOP } = NEAR_WINDOW;
const MIDDLE = (LEFT + RIGHT) / 2;

/** Puts what is measured in units of the drawing. */
export const putNear = (kit: Kit, put: () => void): void => kit.moved([0, 0, 0], [0, 0, 0], put, ROOM_NEARER);

const grownBy = ({ left, right, bottom, top }: Opening, by: number): Opening => ({
    left: left - by,
    right: right + by,
    bottom: bottom - by,
    top: top + by,
});

/** The wall: boards, each lapped over the one below it; `light` is what of the light it throws back. */
export const boardWallPart = partOf('boardWall', function* putBoardWall(kit: Kit, color: string, light: Tone) {
    const hole = grownBy(NEAR_WINDOW, FRAME.wide - 0.6);
    const whole: Opening = { left: LEFT - REACH, right: RIGHT + REACH, bottom: BOTTOM - REACH, top: TOP + REACH };
    // What is seen in the joints, and what keeps the light out.
    putNear(kit, () =>
        kit.wall(outlineOf(whole), [hole], { front: -BOARD.thick, thick: 5 }, times(lit(toneOf(color), light), 0.42)),
    );
    yield;
    // The joints are where the drawing has them: counted from the upper edge of the window.
    const count = Math.ceil(REACH / BOARD.high);
    for (let nth = -count; nth < count; nth++) {
        const foot = TOP + nth * BOARD.high;
        const board = { ...whole, bottom: foot, top: foot + BOARD.high - BOARD.joint };
        const tone = lit(kit.varied(color, 0.03), light);
        const holes = board.bottom < hole.top && board.top > hole.bottom ? [hole] : [];
        putNear(kit, () =>
            kit.hinged([0, foot, 0], [-BOARD.lean, 0, 0], () =>
                kit.wall(outlineOf(board), holes, { front: 0.9, thick: BOARD.thick }, tone, { of: 'boards' }),
            ),
        );
        if (nth % 8 === 0) {
            yield;
        }
    }
});

/** The frame around the window, its reveal and the sill before it. */
export const nearFramePart = partOf('nearFrame', function* putNearFrame(kit: Kit, snow: boolean, frame: string | Tone) {
    const satin = { of: 'satin', soft: 0.7 } as const;
    const outer = grownBy(NEAR_WINDOW, FRAME.wide);
    const wide = outer.right - outer.left;
    putNear(kit, () => {
        putFrame(kit, outer, { wide: FRAME.wide, thick: 4, depth: FRAME.before - 2, color: frame });
        // A rib on the frame, as a joiner would set it off.
        putFrame(kit, grownBy(NEAR_WINDOW, 3.9), { wide: 1.1, thick: 1, depth: FRAME.before + 0.2, color: frame });
        // The reveal back to the leaves, and the fixed frame these close against.
        const deep = 13;
        for (const [size, at] of [
            [
                [1.4, TOP - BOTTOM, deep],
                [LEFT - 0.7, (TOP + BOTTOM) / 2, -deep / 2],
            ],
            [
                [1.4, TOP - BOTTOM, deep],
                [RIGHT + 0.7, (TOP + BOTTOM) / 2, -deep / 2],
            ],
            [
                [RIGHT - LEFT + 2, 1.4, deep],
                [MIDDLE, TOP + 0.7, -deep / 2],
            ],
            [
                [RIGHT - LEFT + 2, 1.4, deep],
                [MIDDLE, BOTTOM - 0.7, -deep / 2],
            ],
        ] as const) {
            kit.box(size, at, frame, { of: 'satin', soft: 0.2 });
        }
        putFrame(kit, NEAR_WINDOW, { wide: 1.6, thick: 4, depth: FRAME.sash - 1.6, color: frame });
        // The sill: a board that leans a little, its nose, and the strip below it.
        kit.box([wide + 8, 2.6, 15], [MIDDLE, BOTTOM - 6.2, 5.6], frame, { ...satin, turn: [0.05, 0, 0] });
        kit.box([wide + 4, 2.2, 4], [MIDDLE, BOTTOM - 8.4, 2.4], frame, satin);
        if (snow) {
            kit.put(blanket([wide + 7, 13.6, 5.4], 1.3, 4), [MIDDLE, BOTTOM - 5.3, 6], SNOW, { of: 'snow' });
            kit.put(blanket([wide + 0.6, 5, 2.6], 0.6, 1.5), [MIDDLE, TOP + FRAME.wide - 0.3, 0.6], SNOW, {
                of: 'snow',
            });
        }
    });
    yield;
});

/** What a leaf is made of: its bars, the bar across it, and the strip of rubber around its glass. */
const LEAF = { wide: 3.1, thick: 4.6, cross: 2.2, rubber: '#5a6169' } as const;

/** What the leaves need to know of the room and of the light. */
export interface NearSash {
    readonly isLit: boolean;
    readonly glass: Glass;
    readonly color: string | Tone;
}

/** Puts a leaf with its glass as it is while it is closed, its handle at one of its edges. */
function putLeaf(
    kit: Kit,
    leaf: Opening,
    depth: number,
    before: Parameters<typeof putPane>[3],
    { glass, color }: NearSash,
    handle?: number,
): void {
    const { left, right, bottom, top } = leaf;
    putFrame(kit, leaf, { wide: LEAF.wide, thick: LEAF.thick, depth, color });
    const pane = grownBy(leaf, -LEAF.wide);
    // A bead that steps down to the glass, and the rubber.
    putFrame(kit, grownBy(pane, 0.4), { wide: 1.3, thick: 2.6, depth, color });
    putFrame(kit, grownBy(pane, -0.7), { wide: 0.45, thick: 1.2, depth, color: LEAF.rubber });
    const across = top - (top - bottom) * 0.32;
    kit.box([right - left - 2 * LEAF.wide, LEAF.cross, 2.8], [(left + right) / 2, across, depth], color, {
        of: 'satin',
        soft: 0.6,
    });
    putPane(kit, pane, depth - 0.3, before, glass);
    if (handle !== undefined) {
        const metal = { of: 'metal', soft: 0.5 } as const;
        const y = bottom + (top - bottom) * 0.42;
        const front = depth + LEAF.thick / 2;
        kit.box([2, 6.4, 0.8], [handle, y, front + 0.3], '#c3cad1', metal);
        kit.rod([0.55, 0.55], 2, [handle, y + 1, front + 1.4], '#c3cad1', { of: 'metal', turn: [Math.PI / 2, 0, 0] });
        kit.box([1.3, 7.4, 1.1], [handle, y - 2, front + 2.4], '#d5dbe1', metal);
    }
}

/** The two leaves of the closed window, and where the handle of each would be. */
const HALF = (RIGHT - LEFT) / LEAVES;
const BOTH = {
    left: { ...NEAR_WINDOW, right: LEFT + HALF },
    right: { ...NEAR_WINDOW, left: RIGHT - HALF },
} as const;

/** Puts the hinges at the edge of the window. */
function putHinges(kit: Kit, x: number, z: number): void {
    for (const share of [0.16, 0.84]) {
        kit.rod([0.9, 0.9], 5, [x, BOTTOM + (TOP - BOTTOM) * share, z], '#c3cad1', { of: 'metal', sides: 14 });
    }
}

/** How far the leaves swing out and how far the window is tilted (radians). */
const SWUNG = { left: 1.97, right: 2.42, tilted: 0.5 } as const;

/** How far before the wall the hinges are. */
const HINGE = 5;

/** The dark above a tilted window, as the drawing has it. */
const GAP = { color: '#0e1a2c', high: 13 } as const;

/** The window: closed, tilted, or its leaves swung out. */
export const nearSashPart = partOf('nearSash', function* putNearSash(kit: Kit, open: Openness, sash: NearSash) {
    const { isLit, color } = sash;
    const inner = grownBy(NEAR_WINDOW, -0.5);
    const whole = (depth: number, before: Parameters<typeof putPane>[3]): void => {
        const mullion = LEAF.wide - 1.2;
        putLeaf(kit, { ...inner, right: MIDDLE }, depth, before, sash);
        putLeaf(kit, { ...inner, left: MIDDLE }, depth, before, sash, MIDDLE + LEAF.wide / 2);
        // The strip that covers where the leaves meet.
        kit.box([mullion, inner.top - inner.bottom - 1, 1.2], [MIDDLE - 0.6, (TOP + BOTTOM) / 2, depth + 2.6], color, {
            of: 'satin',
            soft: 0.5,
        });
    };
    putNear(kit, () => {
        switch (open) {
            case 'closed':
                whole(FRAME.sash, isLit ? 'lit' : 'dark');
                break;
            case 'tilted':
                kit.box([RIGHT - LEFT, GAP.high, 1], [MIDDLE, TOP - GAP.high / 2, FRAME.sash - 1], GAP.color, {
                    of: 'shining',
                    soft: 0,
                });
                kit.hinged([MIDDLE, BOTTOM, HINGE], [SWUNG.tilted, 0, 0], () =>
                    whole(HINGE, isLit ? 'tilted' : 'dark'),
                );
                // The stays that hold it.
                for (const x of [LEFT + 1.4, RIGHT - 1.4]) {
                    const [y, out] = [TOP - 22, Math.sin(SWUNG.tilted) * (TOP - 22)];
                    kit.box([0.8, 1.6, out + 9], [x, y, HINGE + out / 2 - 5], '#b9c1c9', { of: 'metal', soft: 0.3 });
                }
                break;
            case 'open':
                kit.hinged([LEFT, BOTTOM, HINGE], [0, -SWUNG.left, 0], () =>
                    putLeaf(kit, BOTH.left, HINGE, 'wall', sash),
                );
                kit.hinged([RIGHT, BOTTOM, HINGE], [0, SWUNG.right, 0], () =>
                    putLeaf(kit, BOTH.right, HINGE, 'wall', sash),
                );
                putHinges(kit, LEFT, HINGE - 1);
                putHinges(kit, RIGHT, HINGE - 1);
        }
    });
    yield;
});

/** How far the air takes a curtain out of the window: to the flowers, not through them. */
const BLOWN = 12;

/** A curtain: from its rail to its hem, in folds; `blown` is how far the air takes it out of the window. */
function curtain(from: number, to: number, hem: number, depth: number, blown: number): ReturnType<typeof net> {
    const [columns, rows] = [44, 22];
    const shares = (count: number): number[] => Array.from({ length: count + 1 }, (_, index) => index / count);
    const top = TOP - 1.2;
    return net(shares(columns), shares(rows), (u, v) => {
        const way = u * Math.PI * 9;
        const fold = Math.sin(way) * (0.9 + 1.1 * v) + Math.sin(way * 0.37 + 2) * 0.8 * v;
        const out = blown * v ** 1.7 * (0.55 + 0.45 * Math.sin(u * 2.4 + 0.5));
        return [
            from + u * (to - from) * (1 + 0.42 * v * (blown ? 1 : 0)) + v * v * blown * 0.3,
            top - v * (top - hem) * (1 - 0.05 * Math.sin(u * 7) * v),
            depth + fold + out,
        ];
    });
}

/** The curtains to both sides of the window; the air takes the left one out of an open one. */
export const curtainPart = partOf(
    'curtain',
    function* putCurtains(kit: Kit, isOpen: boolean, { isLit, glass }: NearSash) {
        const depth = FRAME.sash - 6;
        const linen = toneOf('#f6efe2');
        const inRoom: Paint = isLit
            ? (at, facing) => {
                  const across = Math.max(0, facing.z) * 0.55 + 0.45;
                  const up = (at.y - BOTTOM) / (TOP - BOTTOM);
                  return times(
                      mixed(toneOf('#e9a85c'), toneOf('#ffe2b0'), 0.35 + 0.5 * up),
                      across * (0.75 + 0.35 * up),
                  );
              }
            : (_, facing) =>
                  times(mixed(linen, toneOf(glass.indoors), 0.45), glass.dim * (0.12 + 0.34 * Math.max(0, facing.z)));
        putNear(kit, () => {
            kit.rod([0.7, 0.7], RIGHT - LEFT, [MIDDLE, TOP - 1.4, depth], inRoom, {
                of: 'shining',
                turn: [0, 0, Math.PI / 2],
            });
            kit.put(curtain(RIGHT - 13, RIGHT + 1, BOTTOM - 6, depth, 0), [0, 0, 0], inRoom, { of: 'shining' });
            if (!isOpen) {
                kit.put(curtain(LEFT - 1, LEFT + 13, BOTTOM - 6, depth, 0), [0, 0, 0], inRoom, { of: 'shining' });
            } else if (isLit && glass.dim < 1) {
                // In the dark the lamp of the room shines through it.
                kit.put(
                    curtain(LEFT + 1, LEFT + 25, BOTTOM + 3, FRAME.sash + 3, BLOWN),
                    [0, 0, 0],
                    (at, facing) =>
                        times(
                            toneOf('#ffd9a0'),
                            (0.5 + 0.5 * Math.max(0, facing.z)) * (0.75 + (0.35 * (at.y - BOTTOM)) / TOP),
                        ),
                    { of: 'shining' },
                );
            } else {
                kit.put(curtain(LEFT + 1, LEFT + 25, BOTTOM + 3, FRAME.sash + 3, BLOWN), [0, 0, 0], linen, {
                    of: 'leaf',
                });
            }
        });
        yield;
    },
);

/** The lamp of the room, as far as it shines out of the window; in units of the drawing. */
export const NEAR_LAMP: WindowLamp = {
    opening: NEAR_WINDOW,
    depth: FRAME.sash,
    from: [MIDDLE, TOP + 22, -62] as Three,
    panes: LEAVES,
};
