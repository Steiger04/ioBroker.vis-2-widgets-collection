/**
 * One slope of a roof of single tiles, with the board under them, the one along its edge and its gutter.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/tiledSlope
 */
import type { Steps } from '../../studio/pictureOrder';
import type { Kit } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import { times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';

/** How thick a roof is, and how much lighter than drawn: it lies in the sun. */
export const TILED = { thick: 9, light: 1.35 } as const;

/** A slope. */
export interface TiledSlope {
    /** Its upper edge at the depth 0. */
    readonly ridge: readonly [x: number, y: number];
    /** Whether it falls to the right or to the left. */
    readonly side: -1 | 1;
    /** How steep it is (radians), and how long down to the gutter. */
    readonly slope: number;
    readonly length: number;
    /** From where to where it lies. */
    readonly front: number;
    readonly back: number;
    /** How many rows of tiles lie on it. */
    readonly rows: number;
}

/** How many tiles there are in a row, and how many rows are laid in one step. */
const [COLUMNS, ROWS_AT_ONCE] = [18, 8];

/**
 * Puts a slope.
 *
 * @param kit - The kit.
 * @param tiled - The slope.
 * @param tiled.ridge - Its upper edge.
 * @param tiled.side - Where it falls to.
 * @param tiled.slope - How steep it is.
 * @param tiled.length - How long it is.
 * @param tiled.front - Where it begins.
 * @param tiled.back - Where it ends.
 * @param tiled.rows - Its rows of tiles.
 * @param snow - Whether snow lies on it.
 * @param colors - Its colours.
 * @param colors.roof - That of its tiles.
 * @param colors.wood - That of the board under them.
 * @returns Where the middle of its gutter is.
 * @yields {void} After every step.
 */
export function* putTiledSlope(
    kit: Kit,
    { ridge, side, slope, length, front, back, rows }: TiledSlope,
    snow: boolean,
    { roof, wood }: Pick<Colors, 'roof' | 'wood'>,
): Steps<readonly [x: number, y: number]> {
    const [cos, sin] = [Math.cos(slope), Math.sin(slope)];
    /** A point on it: how far down, and how far above it. */
    const on = (down: number, above: number): readonly [x: number, y: number] => [
        ridge[0] + side * (down * cos + above * sin),
        ridge[1] - down * sin + above * cos,
    ];
    const turn = [0, 0, -side * slope] as const;
    const whole = front - back;
    const centre = (front + back) / 2;
    const [x, y] = on(length / 2, 0);
    kit.box([length, TILED.thick, whole - 2], [x, y, centre], wood, { of: 'wood', soft: 0, turn });
    const [down, across] = [length / rows, whole / COLUMNS];
    for (let row = 0; row < rows; row++) {
        const [tx, ty] = on((row + 0.5) * down, TILED.thick / 2 + 2.6);
        for (let column = 0; column < COLUMNS; column++) {
            kit.box(
                [down * 1.22, 3.4, across - 1],
                [tx, ty, front - (column + 0.5) * across],
                times(kit.varied(roof, 0.13), TILED.light),
                { of: 'tile', soft: 1.3, turn: [0, 0, -side * (slope - 0.07)] },
            );
        }
        if ((row + 1) % ROWS_AT_ONCE === 0) {
            yield;
        }
    }
    // The board along its edge, as dark as the roof.
    const [bx, by] = on(length / 2 + 1, 1);
    kit.box([length + 6, 17, 4], [bx, by, front + 1], times(toneOf(roof), TILED.light), {
        of: 'satin',
        soft: 1.2,
        turn,
    });
    const gutter = on(length + 5, -3);
    kit.rod([5.4, 5.4], whole, [...gutter, centre], '#8d959e', { of: 'metal', sides: 14, turn: [Math.PI / 2, 0, 0] });
    if (snow) {
        const [sx, sy] = on(length / 2 + 4, TILED.thick / 2 + 3);
        // The two of one roof do not lie alike.
        kit.put(blanket([length + 20, whole + 20, 15], 9, side + 2), [sx, sy, centre], SNOW, { of: 'snow', turn });
        yield;
    }
    return gutter;
}
