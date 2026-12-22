/**
 * A heap of triangles: everything of one surface that a part of the scene is made of, as one mesh.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/heap
 * @remarks
 * A shape is worked out once and then written into the heap as often as it is used, moved, turned and coloured. So a roof
 * of five hundred tiles is one draw call and no five hundred objects.
 */
import type { Matrix4 } from 'three';
import { BufferAttribute, BufferGeometry, Matrix3, Vector3 } from 'three';

/** A colour as it is reckoned with: linear, above 1 for what shines; the fourth, where there is one, how solid it is. */
export type Tone = readonly [red: number, green: number, blue: number, solid?: number];

/** A shape: its corners, three to a triangle, and the way each faces. */
export interface Shape {
    readonly positions: Float32Array;
    readonly normals: Float32Array;
}

/** The colour of a corner by where it stands and faces. */
export type Shading = (at: Vector3, facing: Vector3) => Tone;

const point = new Vector3();
const facing = new Vector3();
const turned = new Matrix3();
const swungFacing = new Matrix3();

/** A heap of triangles of one surface. */
export class Heap {
    #positions = new Float32Array(3 * 1024);

    #normals = new Float32Array(3 * 1024);

    #tones = new Float32Array(4 * 1024);

    #count = 0;

    /**
     * Adds a shape.
     *
     * @param shape - The shape.
     * @param matrix - Where it stands.
     * @param tone - Its colour, or that of each corner.
     * @param swung - Where it goes once it has its colour: with the leaf it is a part of.
     */
    add(shape: Shape, matrix: Matrix4, tone: Tone | Shading, swung?: Matrix4): void {
        const { positions, normals } = shape;
        const corners = positions.length / 3;
        this.#reserve(this.#count + corners);
        turned.getNormalMatrix(matrix);
        if (swung) {
            swungFacing.getNormalMatrix(swung);
        }
        for (let index = 0; index < corners; index++) {
            point.fromArray(positions, index * 3).applyMatrix4(matrix);
            facing
                .fromArray(normals, index * 3)
                .applyMatrix3(turned)
                .normalize();
            const [red, green, blue, solid = 1] = typeof tone === 'function' ? tone(point, facing) : tone;
            if (swung) {
                point.applyMatrix4(swung);
                facing.applyMatrix3(swungFacing).normalize();
            }
            point.toArray(this.#positions, this.#count * 3);
            facing.toArray(this.#normals, this.#count * 3);
            this.#tones.set([red, green, blue, solid], this.#count * 4);
            this.#count++;
        }
    }

    /**
     * The heap as the graphics chip takes it.
     *
     * @returns Its geometry.
     */
    geometry(): BufferGeometry {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(this.#positions.slice(0, this.#count * 3), 3));
        geometry.setAttribute('normal', new BufferAttribute(this.#normals.slice(0, this.#count * 3), 3));
        geometry.setAttribute('color', new BufferAttribute(this.#tones.slice(0, this.#count * 4), 4));
        return geometry;
    }

    #reserve(corners: number): void {
        if (corners * 3 <= this.#positions.length) {
            return;
        }
        const size = Math.max(corners, (this.#positions.length / 3) * 2);
        const larger = (old: Float32Array, each: number): Float32Array<ArrayBuffer> => {
            const grown = new Float32Array(size * each);
            grown.set(old);
            return grown;
        };
        this.#positions = larger(this.#positions, 3);
        this.#normals = larger(this.#normals, 3);
        this.#tones = larger(this.#tones, 4);
    }
}
