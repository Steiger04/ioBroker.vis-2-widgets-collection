/**
 * The building kit: with it a part of a scene is put together.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/Kit
 * @remarks
 * Measures are units of the drawing, y upwards, the front wall of the house at the depth 0. A part puts its things here one
 * after the other and gets one mesh for each surface it uses; what grows is many times the same leaf, so it comes as an
 * instanced mesh.
 */
import {
    BufferGeometry,
    Color,
    Euler,
    Float32BufferAttribute,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    Object3D,
    Quaternion,
    Vector3,
} from 'three';

import { scattered } from '../../../drawing/pathText';
import { Heap, type Shading, type Shape, type Tone } from './heap';
import { around, type Opening, type Outline } from './outlines';
import { shape, slab } from './shapes';
import { isShaded, type Surface, type Surfaces } from './surfaces';
import { times, toneOf } from './tones';

/** Three measures: along x, y and z. */
export type Three = readonly [x: number, y: number, z: number];

/** A colour: as a style names it, as a tone, or corner by corner. */
export type Paint = string | Tone | Shading;

/** How a thing is put. */
export interface Put {
    /** What it is made of; `matte` by default. */
    readonly of?: Surface;
    /** How far it is turned about x, y and z (radians). */
    readonly turn?: Three;
    /** How it is stretched. */
    readonly stretch?: Three;
    /** How far the edges of a box are softened. */
    readonly soft?: number;
    /** How round a rod or a ball is: its sides. */
    readonly sides?: number;
}

/** A leaf or a blade: what plants are made of many times over. */
export interface Leaf {
    readonly at: Three;
    /** The way it looks. */
    readonly facing: Three;
    readonly size: number;
    /** How many times as long as wide. */
    readonly long?: number;
    readonly tone: Tone;
}

const matrix = new Matrix4();
const place = new Vector3();
const turn = new Quaternion();
const stretch = new Vector3();

/** A leaf, folded a little along its middle; and a blade of grass from its foot. */
const LEAVES = {
    leaf: {
        positions: [0, -0.6, 0, 0.36, 0, 0.1, 0, 0.6, 0, 0, -0.6, 0, 0, 0.6, 0, -0.36, 0, 0.1],
        normals: [0, 0, 1, 0.3, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, -0.3, 0, 1],
    },
    blade: {
        // From both sides, and lit as the ground it stands on: a lawn would be spotted else.
        positions: [-0.14, 0, 0, 0.14, 0, 0, 0.05, 1, 0.22, 0.14, 0, 0, -0.14, 0, 0, 0.05, 1, 0.22],
        normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    },
} as const;

/** The building kit for one part. */
export class Kit {
    readonly #surfaces: Surfaces;

    readonly #heaps = new Map<Surface, Heap>();

    readonly #group = new Group();

    /** The leaf that things are put on just now, as it has swung. */
    #swung?: Matrix4;

    /** Scattered numbers from 0 to 1, the same for the same part every time. */
    readonly random: () => number;

    constructor(surfaces: Surfaces, start: number) {
        this.#surfaces = surfaces;
        this.random = scattered(start);
    }

    /** A number from one to another. */
    between(from: number, to: number): number {
        return from + (to - from) * this.random();
    }

    /** One of several. */
    one<Item>(all: readonly Item[]): Item {
        return all[Math.floor(this.random() * all.length)];
    }

    /** A colour a little lighter or darker: no two bricks are the same. */
    varied(hex: string, by = 0.06): Tone {
        return times(toneOf(hex), 1 + (this.random() - 0.5) * 2 * by);
    }

    /** Puts a shape. */
    put(what: Shape, at: Three, paint: Paint, { of = 'matte', turn: turned, stretch: stretched }: Put = {}): void {
        let heap = this.#heaps.get(of);
        if (!heap) {
            heap = new Heap();
            this.#heaps.set(of, heap);
        }
        matrix.compose(
            place.set(...at),
            turned ? turn.setFromEuler(new Euler(...turned)) : turn.identity(),
            stretched ? stretch.set(...stretched) : stretch.set(1, 1, 1),
        );
        heap.add(what, matrix, typeof paint === 'string' ? toneOf(paint) : paint, this.#swung);
    }

    /**
     * Puts what is fastened to a hinge: put as if it were closed, then turned about the hinge with all of it. Leaves and
     * blades do not go with it.
     */
    hinged(hinge: Three, turned: Three, put: () => void): void {
        this.moved(hinge, turned, () =>
            this.#within(new Matrix4().makeTranslation(-hinge[0], -hinge[1], -hinge[2]), put),
        );
    }

    /**
     * Puts what is made around 0/0/0 somewhere else, turned and so many times as large; leaves and blades do not go
     * with it.
     */
    moved(to: Three, turned: Three, put: () => void, size = 1): void {
        const move = new Matrix4().makeRotationFromEuler(new Euler(...turned)).scale(new Vector3(size, size, size));
        this.#within(move.setPosition(...to), put);
    }

    /** What is put meanwhile is moved, by all that it is put in. */
    #within(move: Matrix4, put: () => void): void {
        const outer = this.#swung;
        this.#swung = outer ? new Matrix4().multiplyMatrices(outer, move) : move;
        put();
        this.#swung = outer;
    }

    /** Puts a box around a point. */
    box(size: Three, at: Three, paint: Paint, { soft = 1.2, ...how }: Put = {}): void {
        this.put(shape('box', ...size, soft), at, paint, how);
    }

    /** Puts an upright rod around a point, narrower or wider at its top. */
    rod([top, bottom]: readonly [number, number], height: number, at: Three, paint: Paint, how: Put = {}): void {
        this.put(shape('rod', top, bottom, height, how.sides ?? 12), at, paint, how);
    }

    /** Puts a ball around a point. */
    ball(radius: number, at: Three, paint: Paint, how: Put = {}): void {
        this.put(shape('ball', radius, how.sides ?? 14), at, paint, how);
    }

    /** Puts a ring that faces forward around a point: its radius and how thick it is. */
    ring([radius, thick]: readonly [number, number], at: Three, paint: Paint, how: Put = {}): void {
        this.put(shape('ring', radius, thick, how.sides ?? 24), at, paint, how);
    }

    /** Puts a single triangle that is seen from both sides, such as cloth. */
    panel([a, b, c]: readonly [Three, Three, Three], paint: Paint, of: Surface = 'leaf'): void {
        const facing = place
            .set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
            .cross(stretch.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]))
            .normalize()
            .toArray();
        const triangle = {
            positions: new Float32Array([...a, ...b, ...c]),
            normals: new Float32Array([...facing, ...facing, ...facing]),
        };
        this.put(triangle, [0, 0, 0], paint, { of });
    }

    /** Puts a wall, its front at a depth, with openings in it. */
    wall(
        outline: Outline,
        openings: readonly Opening[],
        depth: { readonly front: number; readonly thick: number },
        paint: Paint,
        how: Put = {},
    ): void {
        for (const piece of around(outline, openings)) {
            this.put(slab(piece, depth.thick), [0, 0, depth.front], paint, how);
        }
    }

    /** Puts many leaves or blades. */
    leaves(kind: keyof typeof LEAVES, all: readonly Leaf[]): void {
        const { positions, normals } = LEAVES[kind];
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
        geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
        // Its own colour is white: that of each leaf comes with it.
        geometry.setAttribute(
            'color',
            new Float32BufferAttribute(new Float32Array((positions.length / 3) * 4).fill(1), 4),
        );
        const mesh = new InstancedMesh(geometry, this.#surfaces.of(kind), all.length);
        const one = new Object3D();
        const tone = new Color();
        all.forEach(({ at, facing, size, long = 1, tone: [red, green, blue] }, index) => {
            one.position.set(...at);
            if (kind === 'leaf') {
                one.lookAt(at[0] + facing[0], at[1] + facing[1], at[2] + facing[2]);
                one.rotateZ(this.random() * Math.PI * 2);
            } else {
                one.rotation.set((this.random() - 0.5) * 0.5, this.random() * Math.PI * 2, (this.random() - 0.5) * 0.5);
            }
            one.scale.set(size, size * long, size);
            one.updateMatrix();
            mesh.setMatrixAt(index, one.matrix);
            mesh.setColorAt(index, tone.setRGB(red, green, blue));
        });
        mesh.castShadow = kind === 'leaf';
        mesh.receiveShadow = true;
        // Its bounds are those of one leaf.
        mesh.frustumCulled = false;
        this.#group.add(mesh);
    }

    /** What was put together. */
    finish(): Group {
        for (const [surface, heap] of this.#heaps) {
            const mesh = new Mesh(heap.geometry(), this.#surfaces.of(surface));
            mesh.castShadow = isShaded(surface);
            mesh.receiveShadow = isShaded(surface);
            this.#group.add(mesh);
        }
        this.#heaps.clear();
        return this.#group;
    }
}
