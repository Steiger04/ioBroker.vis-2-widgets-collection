/**
 * Lying snow: a blanket with round edges on whatever is flat.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/snow
 */
import { later, type Shape } from './heap';

/** The colour of snow; the light makes it blue or golden. */
export const SNOW = '#f1f6fc';

/** A corner of a net: where it is. */
type Corner = readonly [x: number, y: number, z: number];

/** Where the corners of a net are. */
type Net = [
    across: readonly number[],
    along: readonly number[],
    at: (x: number, z: number, column: number, row: number) => Corner,
];

/**
 * A net of corners as a smooth surface that is seen from above.
 *
 * @param across - Where its lines are along x, rising.
 * @param along - Where its lines are along z, rising.
 * @param at - Where a corner of it is.
 * @returns The shape.
 */
export function net(...[across, along, at]: Net): Shape {
    return later(() => netOf(across, along, at));
}

function netOf(...[across, along, at]: Net): Shape {
    const [columns, rows] = [across.length, along.length];
    const corners = new Float32Array(columns * rows * 3);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            corners.set(at(across[column], along[row], column, row), (row * columns + column) * 3);
        }
    }
    const of = (column: number, row: number): number =>
        (Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))) * 3;
    const facing = new Float32Array(corners.length);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const [west, east, north, south] = [
                of(column - 1, row),
                of(column + 1, row),
                of(column, row - 1),
                of(column, row + 1),
            ];
            const [ux, uy, uz] = [0, 1, 2].map(axis => corners[east + axis] - corners[west + axis]);
            const [vx, vy, vz] = [0, 1, 2].map(axis => corners[south + axis] - corners[north + axis]);
            const [x, y, z] = [vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux];
            const length = Math.hypot(x, y, z) || 1;
            facing.set([x / length, y / length, z / length], of(column, row));
        }
    }
    const count = (columns - 1) * (rows - 1) * 18;
    const positions = new Float32Array(count);
    const normals = new Float32Array(count);
    let index = 0;
    for (let row = 0; row < rows - 1; row++) {
        for (let column = 0; column < columns - 1; column++) {
            const [a, b, c, d] = [of(column, row), of(column, row + 1), of(column + 1, row + 1), of(column + 1, row)];
            for (const corner of [a, b, c, a, c, d]) {
                for (let axis = 0; axis < 3; axis++) {
                    positions[index] = corners[corner + axis];
                    normals[index++] = facing[corner + axis];
                }
            }
        }
    }
    return { positions, normals };
}

/** Where the lines of a net are over a half to each side: close together where the edge is round. */
function linesOver(half: number, round: number, step: number): number[] {
    const edge = [0, 0.05, 0.2, 0.45, 0.75].map(share => half - share * round);
    const flat = half - round;
    const inner = Math.max(1, Math.round((2 * flat) / step));
    return [
        ...edge.map(x => -x),
        ...Array.from({ length: inner + 1 }, (_, index) => -flat + (2 * flat * index) / inner),
        ...edge.reverse(),
    ];
}

/**
 * A blanket of snow around 0/0, lying on y = 0.
 *
 * @param size - How large what it lies on is, and how thick it is.
 * @param size.0 - Its width.
 * @param size.1 - Its depth.
 * @param size.2 - Its thickness.
 * @param hang - How far it hangs over the edge here and there.
 * @param drift - Which one of many: no two lie alike.
 * @returns The shape.
 */
export function blanket([width, deep, thick]: Corner, hang = 0, drift = 0): Shape {
    const [halfWidth, halfDeep] = [width / 2, deep / 2];
    const round = Math.min(thick * 1.25, halfWidth * 0.9, halfDeep * 0.9);
    const step = Math.max(7, thick * 0.6);
    return net(linesOver(halfWidth, round, step), linesOver(halfDeep, round, step), (x, z) => {
        const out = Math.min(
            1,
            Math.hypot(
                Math.max(0, 1 - (halfWidth - Math.abs(x)) / round),
                Math.max(0, 1 - (halfDeep - Math.abs(z)) / round),
            ),
        );
        const swell =
            Math.sin(x * 0.047 + drift) * Math.sin(z * 0.039 + drift * 2.3) +
            0.5 * Math.sin(x * 0.11 + z * 0.09 + drift);
        const over = 0.5 + 0.5 * Math.sin(x * 0.105 + z * 0.052 + drift * 3.1 + Math.sin((x - z) * 0.043 + drift));
        const high = thick * Math.sqrt(1 - out * out) * (1 + 0.14 * swell);
        return [x * (1 + (0.8 * swell) / width), high - (out > 0.98 ? hang * (0.25 + 0.75 * over) : 0), z];
    });
}
