/**
 * The window of a room in the front wall: its frame, its pane and the room behind it.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/window
 */
import type { WindowShape } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { layer, openingOf, outlineOf, strip, type Opening, type Outline } from '../kit/outlines';
import { slab } from '../kit/shapes';
import { toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import { putInterior } from './interior';

/** The frame around the opening, and the sash in it: how wide, and how far before the wall. */
const FRAME = { wide: 5, before: 2.6 } as const;
const SASH = { wide: 3.4, depth: -7 } as const;

/** What the pane throws back of the sky: less where a lamp burns behind it. */
const SKY = { above: toneOf('#a9cde8'), below: toneOf('#5f8aac') } as const;

/** Puts a frame of four bars around an opening, outside of it or inside. */
function putFrame(
    kit: Kit,
    { left, right, bottom, top }: Opening,
    { wide, thick, depth, color }: { wide: number; thick: number; depth: number; color: string },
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

const grownBy = ({ left, right, bottom, top }: Opening, by: number): Opening => ({
    left: left - by,
    right: right + by,
    bottom: bottom - by,
    top: top + by,
});

/** Puts the glass: the sky in it, and the bright band the drawing has across it. */
export function putPane(kit: Kit, window: Opening, depth: number, isLit: boolean): void {
    const { left, right, bottom, top } = window;
    const [width, height] = [right - left, top - bottom];
    const solid = isLit ? 0.05 : 0.5;
    kit.put(
        slab(outlineOf(window), 0.1),
        [0, 0, depth],
        at => {
            const up = (at.y - bottom) / height;
            const [low, high] = [SKY.below, SKY.above];
            return [
                low[0] + (high[0] - low[0]) * up,
                low[1] + (high[1] - low[1]) * up,
                low[2] + (high[2] - low[2]) * up,
                solid * (0.7 + 0.5 * up),
            ];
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
    kit.put(slab(seen, 0.1), [0, 0, depth + 0.4], [0.86, 0.95, 1, isLit ? 0.1 : 0.3], { of: 'pane' });
}

/** A window from the front: its frame and what is behind it, by its make. */
export const windowPart = partOf(
    'window',
    function* putWindow(
        kit: Kit,
        at: WindowShape,
        isLit: boolean,
        depth: number,
        walls: Pick<Opening, 'left' | 'right'>,
        colors: Pick<Colors, 'frame'>,
    ) {
        const window = openingOf(at);
        const { left, right, bottom, top } = window;
        const [width, height] = [right - left, top - bottom];
        const { panes, make, interior } = at;
        const color = colors.frame;
        putFrame(kit, grownBy(window, FRAME.wide), {
            wide: FRAME.wide,
            thick: 4,
            depth: depth + FRAME.before - 1.4,
            color,
        });
        const sash = depth + SASH.depth;
        putFrame(kit, window, { wide: SASH.wide, thick: 5, depth: sash, color });
        const bar = { of: 'satin', soft: 0.6 } as const;
        for (let pane = 1; pane < panes; pane++) {
            kit.box([4, height, 4.4], [left + (width * pane) / panes, (bottom + top) / 2, sash], color, bar);
        }
        if (make === 'pane') {
            kit.box([width, 2.4, 3], [(left + right) / 2, top - height * 0.32, sash], color, bar);
        }
        kit.box([width + 18, 4.6, 14], [(left + right) / 2, bottom - 7.4, depth + 5], color, { soft: 1 });
        yield;
        putInterior(kit, interior, window, isLit, sash - 3, walls);
        yield;
        putPane(kit, window, sash - 0.6, isLit);
    },
);
