/**
 * The house a terrace lies at, as it is seen from near: the corner of its wall, and the door in its side.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/besideTerrace
 */
import type { Kit } from '../kit/Kit';
import type { Opening } from '../kit/outlines';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putFrame, putPane } from './sash';

/** The boards stand upright, as in the drawing; behind them the wall goes on out of every box. */
const BOARD = { wide: 16, thick: 3, joint: 1.1 } as const;
const REACH = { left: 1200, back: 460, high: 900 } as const;

/** The base below them. */
const BASE = 22;

/** The door in its side, along the wall: how far back it begins and ends, and its height over the deck. */
const DOOR = { from: -14, to: -60, bottom: 8, top: 99 } as const;

/** The wall of the house to the left of a terrace, its corner at `corner`. */
export const terraceWallPart = partOf(
    'terraceWall',
    function* putTerraceWall(kit: Kit, corner: number, snow: boolean, { wood, base }: Pick<Colors, 'wood' | 'base'>) {
        const front = 6;
        const { left, back, high } = REACH;
        kit.box([left, high, back], [corner - left / 2 - 4, high / 2, front - 4 - back / 2], kit.varied(wood, 0), {
            of: 'matte',
            soft: 0,
        });
        const upright = { of: 'boards', soft: 0.7 } as const;
        for (let nth = 0; nth * BOARD.wide < left; nth++) {
            const x = corner - BOARD.wide * (nth + 0.5) - 1;
            kit.box(
                [BOARD.wide - BOARD.joint, high, BOARD.thick],
                [x, high / 2 + BASE - 4, front],
                kit.varied(wood, 0.06),
                upright,
            );
            if (nth % 20 === 19) {
                yield;
            }
        }
        for (let nth = 0; nth * BOARD.wide < back; nth++) {
            const z = front - BOARD.wide * (nth + 0.5) - 1;
            const isDoor = z < DOOR.from + 8 && z > DOOR.to - 8;
            const from = isDoor ? DOOR.top + 4 : BASE - 4;
            kit.box(
                [BOARD.thick, high, BOARD.wide - BOARD.joint],
                [corner - 2, from + high / 2, z],
                kit.varied(wood, 0.06),
                upright,
            );
        }
        // A post in the corner, and the base.
        kit.box([5, high, 5], [corner - 1.8, high / 2 + BASE - 4, front - 0.8], wood, upright);
        kit.box([left, BASE, back], [corner - left / 2 + 1.5, BASE / 2 - 2, front + 2 - back / 2], base, {
            of: 'plaster',
            soft: 1.2,
        });
        if (snow) {
            kit.put(blanket([left, 6, 3], 0.6, 2), [corner - left / 2 + 2, BASE - 2.4, front + 1], SNOW, {
                of: 'snow',
            });
        }
        yield;
    },
);

/** The doorway in that wall; its leaf is that of the terrace (`terraceDoorPart`), which is there while it is not closed. */
export const terraceDoorwayPart = partOf(
    'terraceDoorway',
    function* putDoorway(kit: Kit, corner: number, isClosed: boolean, glass: Glass, { frame }: Pick<Colors, 'frame'>) {
        const { from, to, bottom, top } = DOOR;
        const opening: Opening = { left: -from, right: -to, bottom, top };
        // Turned to the side: what is right in it lies further back.
        kit.moved([corner, 0, 0], [0, Math.PI / 2, 0], () => {
            putFrame(
                kit,
                { ...opening, left: opening.left - 4, right: opening.right + 4, top: top + 4 },
                {
                    wide: 4.4,
                    thick: 5,
                    depth: 0.6,
                    color: frame,
                },
            );
            const [middle, wide, high] = [
                (opening.left + opening.right) / 2,
                opening.right - opening.left,
                top - bottom,
            ];
            kit.box([wide, high, 1], [middle, (top + bottom) / 2, -2.4], isClosed ? glass.below : '#101c2e', {
                of: 'shining',
                soft: 0,
            });
            if (isClosed) {
                putFrame(kit, opening, { wide: 4, thick: 3.4, depth: 0, color: frame });
                const pane = { left: opening.left + 4, right: opening.right - 4, bottom: bottom + 4, top: top - 4 };
                putPane(kit, pane, -0.4, 'dark', glass);
                kit.box([1.6, 8, 2.4], [opening.left + 5.4, bottom + high * 0.44, 2.6], '#aeb8c2', {
                    of: 'metal',
                    soft: 0.5,
                });
            }
        });
        yield;
    },
);
