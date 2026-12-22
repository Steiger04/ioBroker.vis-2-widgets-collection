/**
 * The shapes everything is built of, each worked out once for its measures.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/shapes
 */
import { CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three';

import { later, type Shape } from './heap';
import type { Outline } from './outlines';

type Vector = readonly [number, number, number];

/** Collects triangles, each turned so that it faces the way its corners do. */
class Triangles {
    readonly #positions: number[] = [];

    readonly #normals: number[] = [];

    add(corners: readonly [Vector, Vector, Vector], facing: readonly [Vector, Vector, Vector]): void {
        const [a, b, c] = corners;
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const along = [0, 1, 2].reduce(
            (sum, axis) => sum + across[axis] * (facing[0][axis] + facing[1][axis] + facing[2][axis]),
            0,
        );
        for (const index of along < 0 ? [0, 2, 1] : [0, 1, 2]) {
            this.#positions.push(...corners[index]);
            this.#normals.push(...facing[index]);
        }
    }

    quad(corners: readonly [Vector, Vector, Vector, Vector], facing: readonly [Vector, Vector, Vector, Vector]): void {
        const [a, b, c, d] = corners;
        const [fa, fb, fc, fd] = facing;
        this.add([a, b, c], [fa, fb, fc]);
        this.add([a, c, d], [fa, fc, fd]);
    }

    get shape(): Shape {
        return { positions: new Float32Array(this.#positions), normals: new Float32Array(this.#normals) };
    }
}

const SIGNS = [-1, 1] as const;

/** A box around 0/0/0 with softened edges: an edge that catches light is what makes a thing look built. */
function box(width: number, height: number, depth: number, soft: number): Shape {
    const half = [width / 2, height / 2, depth / 2];
    const edge = Math.min(soft, ...half.map(one => one * 0.9));
    const triangles = new Triangles();
    const unit = (axis: number, sign: number): Vector =>
        [0, 1, 2].map(i => (i === axis ? sign : 0)) as unknown as Vector;
    /** The corner of a side: pulled in along the two other axes. */
    const corner = (signs: Vector, side: number): Vector =>
        signs.map((sign, i) => sign * (half[i] - (i === side ? 0 : edge))) as unknown as Vector;
    for (const side of [0, 1, 2]) {
        const [u, v] = [(side + 1) % 3, (side + 2) % 3];
        for (const sign of SIGNS) {
            const at = (a: number, b: number): Vector => {
                const signs = [0, 0, 0];
                signs[side] = sign;
                signs[u] = a;
                signs[v] = b;
                return corner(signs as unknown as Vector, side);
            };
            const facing = unit(side, sign);
            triangles.quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [facing, facing, facing, facing]);
        }
        if (!edge) {
            continue;
        }
        // The softened edges along this axis, between the sides of the two others.
        for (const a of SIGNS) {
            for (const b of SIGNS) {
                const at = (end: number, face: number): Vector => {
                    const signs = [0, 0, 0];
                    signs[side] = end;
                    signs[u] = a;
                    signs[v] = b;
                    return corner(signs as unknown as Vector, face);
                };
                const [fu, fv] = [unit(u, a), unit(v, b)];
                triangles.quad([at(-1, u), at(1, u), at(1, v), at(-1, v)], [fu, fu, fv, fv]);
            }
        }
    }
    if (edge) {
        for (const x of SIGNS) {
            for (const y of SIGNS) {
                for (const z of SIGNS) {
                    const signs = [x, y, z] as const;
                    triangles.add(
                        [corner(signs, 0), corner(signs, 1), corner(signs, 2)],
                        [unit(0, x), unit(1, y), unit(2, z)],
                    );
                }
            }
        }
    }
    return triangles.shape;
}

/** The corners of the two triangles of a tile. */
const TILE = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
] as const;

/** A flat rectangle around 0/0 that faces forward, in tiles, for what is shaded corner by corner. */
function sheet(width: number, height: number, across: number, down: number): Shape {
    // Written at once and not triangle by triangle: the ground has ten thousand of them.
    const positions = new Float32Array(across * down * 18);
    const normals = new Float32Array(positions.length);
    let index = 0;
    for (let i = 0; i < across; i++) {
        for (let j = 0; j < down; j++) {
            for (const [right, up] of TILE) {
                positions[index] = ((i + right) / across - 0.5) * width;
                positions[index + 1] = ((j + up) / down - 0.5) * height;
                normals[index + 2] = 1;
                index += 3;
            }
        }
    }
    return { positions, normals };
}

/**
 * A flat outline that is given a thickness, from the depth 0 backwards.
 *
 * @param outline - The outline.
 * @param depth - How thick it is.
 * @returns The shape.
 */
export function slab(outline: Outline, depth: number): Shape {
    return later(() => slabOf(outline, depth));
}

function slabOf(outline: Outline, depth: number): Shape {
    const triangles = new Triangles();
    const front: Vector = [0, 0, 1];
    const back: Vector = [0, 0, -1];
    const at = (index: number, z: number): Vector => [outline[index][0], outline[index][1], z];
    for (let index = 1; index < outline.length - 1; index++) {
        triangles.add([at(0, 0), at(index, 0), at(index + 1, 0)], [front, front, front]);
        triangles.add([at(0, -depth), at(index, -depth), at(index + 1, -depth)], [back, back, back]);
    }
    outline.forEach(([x, y], index) => {
        const next = (index + 1) % outline.length;
        const [dx, dy] = [outline[next][0] - x, outline[next][1] - y];
        const length = Math.hypot(dx, dy);
        if (length > 1e-6) {
            const out: Vector = [dy / length, -dx / length, 0];
            triangles.quad([at(index, 0), at(next, 0), at(next, -depth), at(index, -depth)], [out, out, out, out]);
        }
    });
    return triangles.shape;
}

/** What a geometry of three is made of. */
function shapeOf(geometry: BufferGeometry): Shape {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    return {
        positions: Float32Array.from(flat.attributes.position.array),
        normals: Float32Array.from(flat.attributes.normal.array),
    };
}

/** What each shape is measured by. */
interface Measures {
    readonly box: Parameters<typeof box>;
    readonly sheet: Parameters<typeof sheet>;
    readonly rod: [top: number, bottom: number, height: number, sides: number];
    readonly ball: [radius: number, detail: number];
    readonly ring: [radius: number, thickness: number, detail: number];
}

const MAKERS: { readonly [Name in keyof Measures]: (...measures: Measures[Name]) => Shape } = {
    box,
    sheet,
    rod: (top, bottom, height, sides) => shapeOf(new CylinderGeometry(top, bottom, height, sides)),
    ball: (radius, detail) => shapeOf(new SphereGeometry(radius, detail, Math.ceil(detail * 0.66))),
    ring: (radius, thickness, detail) =>
        shapeOf(new TorusGeometry(radius, thickness, Math.max(6, Math.round(detail / 3)), detail)),
};

const made = new Map<string, Shape>();

/**
 * A shape of its measures; worked out once.
 *
 * @param name - Which one: a `box` with softened edges, a `sheet`, a `rod`, a `ball` or a `ring`.
 * @param measures - Its measures.
 * @returns The shape, around 0/0/0.
 */
export function shape<Name extends keyof Measures>(name: Name, ...measures: Measures[Name]): Shape {
    const key = `${name} ${measures.join(' ')}`;
    let found = made.get(key);
    if (!found) {
        found = later(() => MAKERS[name](...measures));
        made.set(key, found);
    }
    return found;
}

/** Forgets the shapes that were worked out; they are worked out anew when they are needed again. */
export function forgetShapes(): void {
    made.clear();
}
