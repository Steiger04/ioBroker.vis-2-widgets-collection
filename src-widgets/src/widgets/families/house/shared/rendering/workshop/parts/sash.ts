/**
 * The sash of a window: its leaves with their glass, closed, tilted or swung out.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/sash
 * @remarks
 * How open a window is has to be read where the whole house is no larger than a hand, so a sash opens to the outside and
 * further than one does: the leaves stand off the wall and catch the light, a tilted one leaves a clear gap.
 */
import type { DeviceStateOf } from '../../../deviceList';
import type { WindowShape } from '../../../drawing/places';
import type { Tone } from '../kit/heap';
import type { Kit, Three } from '../kit/Kit';
import { layer, outlineOf, strip, type Opening, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { mixed, times, toneOf } from '../kit/tones';
import type { Glass } from '../look/light';

/** How open a window is. */
export type Openness = DeviceStateOf<'window'>;

/** How solid the sky stands in the glass: before a dark room, before a lit one, there also tilted, and before the wall. */
const MIRRORS = { dark: 0.5, lit: 0.05, tilted: 0.24, wall: 0.62 } as const;

type Before = keyof typeof MIRRORS;

/** The bars of a sash. */
const BARS = { wide: 3.4, thick: 5, between: 4, across: 2.4 } as const;

/** How far a leaf swings out about its hinge, and how far a sash is tilted, by its make (radians). */
const SWINGS = { left: 2.05, right: 2.3, narrow: 2.5, low: 2.25 } as const;
const TILTS = { pane: 0.52, narrow: 0.52, low: 0.95 } as const;

/** The dark a tilted sash opens to, as the drawing has it: a lit room alone would not tell the gap from the glass. */
const GAP = { color: '#101c2e', high: { pane: 10, narrow: 10, low: 6 } } as const;

/** What a leaf leaves free before the next window: the frame of that, and what it is moved by standing off the wall. */
const CLEAR = 14;

/** How far a leaf swings that has something beside it: no further than that leaves room, or it would hide it. */
const swingBeside = (most: number, wide: number, room: number): number =>
    Math.min(most, Math.PI - Math.acos(Math.min(1, Math.max(0.05, (room - CLEAR) / wide))));

/** How far before the wall the hinges are. */
const HINGE = 4;

/** What a sash is made of. */
export interface Sash {
    readonly shape: Pick<WindowShape, 'panes' | 'make'>;
    /** The opening it closes. */
    readonly window: Opening;
    readonly isLit: boolean;
    readonly color: string;
    readonly glass: Glass;
    /** How much wall there is to its left and to its right before the next opening. */
    readonly beside: Readonly<Record<'left' | 'right', number>>;
}

/**
 * Puts a frame of four bars around an opening, inside of it.
 *
 * @param kit - The kit.
 * @param opening - The opening.
 * @param opening.left - Its left edge.
 * @param opening.right - Its right edge.
 * @param opening.bottom - Its lower edge.
 * @param opening.top - Its upper edge.
 * @param bars - The bars.
 * @param bars.wide - How wide they are.
 * @param bars.thick - How thick they are.
 * @param bars.depth - The depth of their middle.
 * @param bars.color - Their colour.
 */
export function putFrame(
    kit: Kit,
    { left, right, bottom, top }: Opening,
    { wide, thick, depth, color }: { wide: number; thick: number; depth: number; color: string | Tone },
): void {
    const [width, height] = [right - left, top - bottom];
    const how = { of: 'satin', soft: 0.7 } as const;
    for (const y of [bottom + wide / 2, top - wide / 2]) {
        kit.box([width, wide, thick], [(left + right) / 2, y, depth], color, how);
    }
    for (const x of [left + wide / 2, right - wide / 2]) {
        kit.box([wide, height - 2 * wide, thick], [x, (bottom + top) / 2, depth], color, how);
    }
}

/**
 * Puts the glass: the sky in it, and the bright band the drawing has across it.
 *
 * @param kit - The kit.
 * @param pane - Where it is.
 * @param depth - Its depth.
 * @param before - What it stands before.
 * @param glass - What it shows of the light outside.
 */
export function putPane(kit: Kit, pane: Opening, depth: number, before: Before, glass: Glass): void {
    const { left, right, bottom, top } = pane;
    const [width, height] = [right - left, top - bottom];
    const [above, below, bright] = [glass.above, glass.below, glass.band].map(toneOf);
    kit.put(
        slab(outlineOf(pane), 0.1),
        [0, 0, depth],
        at => {
            const up = (at.y - bottom) / height;
            const [red, green, blue] = mixed(below, above, up);
            return [red, green, blue, MIRRORS[before] * (0.7 + 0.5 * up)];
        },
        { of: 'pane' },
    );
    const band: Outline = [
        [left, top - height],
        [left + width * 0.65, top],
        [left + width * 0.45, top],
        [left, top - height * 0.7],
    ];
    const seen = strip(layer(band, bottom, top), left, right);
    kit.put(slab(seen, 0.1), [0, 0, depth + 0.4], [bright[0], bright[1], bright[2], before === 'lit' ? 0.1 : 0.3], {
        of: 'pane',
    });
}

/** Puts a sash with all its panes, as it is while it is closed. */
function putWhole(kit: Kit, { shape, window, color, glass }: Sash, depth: number, before: Before): void {
    const { left, right, bottom, top } = window;
    const [width, height] = [right - left, top - bottom];
    putFrame(kit, window, { wide: BARS.wide, thick: BARS.thick, depth, color });
    const bar = { of: 'satin', soft: 0.6 } as const;
    for (let pane = 1; pane < shape.panes; pane++) {
        const x = left + (width * pane) / shape.panes;
        kit.box([BARS.between, height, 4.4], [x, (bottom + top) / 2, depth], color, bar);
    }
    if (shape.make === 'pane') {
        kit.box([width, BARS.across, 3], [(left + right) / 2, top - height * 0.32, depth], color, bar);
    }
    putPane(kit, window, depth - 0.6, before, glass);
}

/** The curtain the air takes out of an open window: how it hangs from its rail and blows over the sill. */
function putCurtain(kit: Kit, { window: { left, right, bottom, top }, isLit, glass }: Sash, depth: number): void {
    const [width, height] = [right - left, top - bottom];
    const wide = Math.min(26, width * 0.34);
    const [across, down] = [10, 10];
    const at = (i: number, j: number): Three => {
        const [u, v] = [i / across, j / down];
        const fold = Math.sin(u * Math.PI * 5) * (1.6 + 1.4 * v);
        return [
            left + 3 + u * wide * (1 + 0.35 * v) + v * v * 9,
            top - 2 - v * height * (0.86 + 0.06 * Math.sin(u * 7)),
            depth + fold + 24 * v ** 1.6 * (0.55 + 0.45 * u),
        ];
    };
    // In the dark the lamp of the room shines through it.
    const glows = isLit && glass.dim < 1;
    const cloth = glows ? times(toneOf('#ffdca8'), 0.95) : '#f7faff';
    const of = glows ? 'shining' : 'leaf';
    for (let i = 0; i < across; i++) {
        for (let j = 0; j < down; j++) {
            kit.panel([at(i, j), at(i, j + 1), at(i + 1, j)], cloth, of);
            kit.panel([at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], cloth, of);
        }
    }
    kit.box([width, 1.4, 1.4], [(left + right) / 2, top - 2, depth], '#f7faff', { of: 'satin', soft: 0.4 });
}

/** Puts the leaves of an open window. */
function putOpen(kit: Kit, sash: Sash, depth: number, front: number): void {
    const { shape, window } = sash;
    const { left, right, bottom, top } = window;
    /** A leaf that has swung out about its hinge. */
    const leaf = (part: Partial<Opening>, hinge: Three, turned: Three): void =>
        kit.hinged(hinge, turned, () =>
            putWhole(
                kit,
                {
                    ...sash,
                    shape: { ...shape, panes: shape.make === 'low' ? shape.panes : 1 },
                    window: { ...window, ...part },
                },
                front,
                'wall',
            ),
        );
    if (shape.make === 'low') {
        leaf({}, [left, top, front], [-SWINGS.low, 0, 0]);
        return;
    }
    if (shape.make === 'narrow') {
        // It swings away from the door it stands beside.
        leaf({}, [right, bottom, front], [0, SWINGS.narrow, 0]);
        return;
    }
    const wide = (right - left) / shape.panes;
    leaf({ right: left + wide }, [left, bottom, front], [0, -swingBeside(SWINGS.left, wide, sash.beside.left), 0]);
    if (shape.panes > 1) {
        leaf(
            { left: right - wide },
            [right, bottom, front],
            [0, swingBeside(SWINGS.right, wide, sash.beside.right), 0],
        );
    }
    if (shape.panes > 2) {
        // What is between the leaves stays closed.
        const fixed = { left: left + wide, right: right - wide, bottom, top };
        const between = { ...sash, shape: { ...shape, panes: shape.panes - 2 }, window: fixed };
        putWhole(kit, between, depth, sash.isLit ? 'lit' : 'dark');
    }
    putCurtain(kit, sash, depth);
}

/** Puts a sash that is tilted, and the gap above it. */
function putTilted(kit: Kit, sash: Sash, depth: number, front: number): void {
    const { left, right, bottom, top } = sash.window;
    const { make } = sash.shape;
    const high = GAP.high[make];
    kit.box([right - left, high, 1], [(left + right) / 2, top - high / 2, depth - 1], GAP.color, {
        of: 'shining',
        soft: 0,
    });
    kit.hinged([left, bottom, front], [TILTS[make], 0, 0], () =>
        putWhole(kit, sash, front, sash.isLit ? 'tilted' : 'dark'),
    );
}

/**
 * Puts the sash of a window.
 *
 * @param kit - The kit.
 * @param sash - What it is made of.
 * @param open - How open it is.
 * @param depth - The depth it is closed at.
 * @param wall - The depth of the front of its wall.
 */
export function putSash(kit: Kit, sash: Sash, open: Openness, depth: number, wall: number): void {
    const front = wall + HINGE;
    switch (open) {
        case 'closed':
            putWhole(kit, sash, depth, sash.isLit ? 'lit' : 'dark');
            break;
        case 'tilted':
            putTilted(kit, sash, depth, front);
            break;
        case 'open':
            putOpen(kit, sash, depth, front);
    }
}
