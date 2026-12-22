/**
 * The window of a room in the front wall: its frame, its sash and the room behind it.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/window
 */
import type { WindowShape } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { openingOf, type Opening } from '../kit/outlines';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putInterior } from './interior';
import { putFrame, putSash, type Openness, type Sash } from './sash';

/** The frame around the opening: how wide, and how far before the wall; and how far behind that the closed sash is. */
const FRAME = { wide: 5, before: 2.6, sash: -7 } as const;

const grownBy = ({ left, right, bottom, top }: Opening, by: number): Opening => ({
    left: left - by,
    right: right + by,
    bottom: bottom - by,
    top: top + by,
});

/** What a window shows of its room. */
export interface WindowState {
    readonly isLit: boolean;
    readonly open: Openness;
}

/** What it is like outside and in the house just now. */
export interface WindowNow {
    readonly glass: Glass;
    readonly snow: boolean;
    readonly christmas: boolean;
}

/** How far behind its opening the lamp of a room hangs and how far above, as far as its beam goes by it. */
const LAMP = { back: 70, above: 30 } as const;

/**
 * The lamp of a room, as its light falls out of the window.
 *
 * @param at - The window.
 * @param depth - The depth of its wall.
 * @returns It.
 */
export function lampBehind(at: WindowShape, depth: number): Lamp {
    const opening = openingOf(at);
    return {
        opening,
        depth: depth + FRAME.sash,
        from: [(opening.left + opening.right) / 2, opening.top + LAMP.above, depth - LAMP.back],
        panes: at.panes,
    };
}

/**
 * A window from the front, by its make: what it shows, the depth of its wall, the walls to both sides of its room, and how
 * much of the front wall is free beside it, and what it is like just now.
 */
export const windowPart = partOf(
    'window',
    function* putWindow(
        kit: Kit,
        at: WindowShape,
        { isLit, open }: WindowState,
        depth: number,
        walls: Pick<Opening, 'left' | 'right'>,
        beside: Sash['beside'],
        now: WindowNow,
        { frame: color }: Pick<Colors, 'frame'>,
    ) {
        const window = openingOf(at);
        const { left, right, bottom } = window;
        putFrame(kit, grownBy(window, FRAME.wide), {
            wide: FRAME.wide,
            thick: 4,
            depth: depth + FRAME.before - 1.4,
            color,
        });
        kit.box([right - left + 18, 4.6, 14], [(left + right) / 2, bottom - 7.4, depth + 5], color, { soft: 1 });
        if (now.snow && at.make !== 'low') {
            kit.put(
                blanket([right - left + 19, 15, 5], 1.6, left),
                [(left + right) / 2, bottom - 5.4, depth + 5],
                SNOW,
                {
                    of: 'snow',
                },
            );
        }
        yield;
        const sash = depth + FRAME.sash;
        putInterior(kit, at.interior, window, isLit, sash - 3, walls, now);
        yield;
        putSash(kit, { shape: at, window, isLit, color, beside, glass: now.glass }, open, sash, depth);
    },
);
