/**
 * The windows of the neighbours in a block of flats: around the flat, and nobody says anything of what is behind them.
 *
 * @module widgets/families/house/shared/drawing/neighbours
 */
import type { Rect } from './places';

/** Floor by floor: where they stand, how wide, and behind which a curtain is drawn. */
const NEIGHBOURS = {
    floors: [-360, -270, -90],
    height: 52,
    windows: [
        [-226, 68],
        [-128, 42],
        [-56, 70],
        [44, 60],
        [136, 92],
    ],
    curtains: [[1, 4], [2], [0]],
} as const;

/** The window of a neighbour. */
export interface NeighbourWindow extends Rect {
    readonly isCurtained: boolean;
}

/** The second window of the ground floor gives way to the entrance. */
const isEntrance = (floor: number, index: number): boolean => floor === 2 && index === 2;

/** All of them. */
export const neighbourWindows: readonly NeighbourWindow[] = NEIGHBOURS.floors.flatMap((y, floor) =>
    NEIGHBOURS.windows.flatMap(([x, width], index) =>
        isEntrance(floor, index)
            ? []
            : [
                  {
                      x,
                      y,
                      width,
                      height: NEIGHBOURS.height,
                      isCurtained: (NEIGHBOURS.curtains[floor] as readonly number[]).includes(index),
                  },
              ],
    ),
);
