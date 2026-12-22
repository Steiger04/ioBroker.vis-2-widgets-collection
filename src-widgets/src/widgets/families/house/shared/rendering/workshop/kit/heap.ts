/**
 * A heap of triangles: everything of one surface that a part of the scene is made of, as one mesh.
 *
 * @module widgets/families/house/shared/rendering/workshop/kit/heap
 * @remarks
 * A shape is worked out once and then written into the heap as often as it is used, moved, turned and coloured. So a roof
 * of five hundred tiles is one draw call and no five hundred objects. It is written step by step.
 */
import { BufferAttribute, BufferGeometry, Matrix3, Vector3, type Matrix4 } from 'three';

import type { Steps } from '../../studio/pictureOrder';

/** A colour as it is reckoned with: linear, above 1 for what shines; the fourth, where there is one, how solid it is. */
export type Tone = readonly [red: number, green: number, blue: number, solid?: number];

/** A shape: its corners, three to a triangle, and the way each faces. */
export interface Shape {
    readonly positions: Float32Array;
    readonly normals: Float32Array;
}

/**
 * A shape that is worked out when it is first looked at: then parts may put as many as they like in one step, and working
 * them out is cut into steps with the heap.
 *
 * @param make - Works it out.
 * @returns The shape.
 */
export function later(make: () => Shape): Shape {
    let made: Shape | undefined;
    return {
        get positions() {
            return (made ??= make()).positions;
        },
        get normals() {
            return (made ??= make()).normals;
        },
    };
}

/** The colour of a corner by where it stands and faces. */
export type Shading = (at: Vector3, facing: Vector3) => Tone;

const point = new Vector3();
const facing = new Vector3();
const turned = new Matrix3();
const swungFacing = new Matrix3();

/** A shape as it is put: where it stands and its colour, or that of each corner. */
export interface Piece {
    readonly shape: Shape;
    readonly matrix: Matrix4;
    readonly tone: Tone | Shading;
    /** Where it goes once it has its colour: with the leaf it is a part of. */
    readonly swung?: Matrix4;
}

/** How many corners are written in one step. */
const CORNERS_AT_ONCE = 1500;

/**
 * Writes a heap of triangles of one surface as the graphics chip takes it.
 *
 * @param pieces - What it is made of.
 * @returns Its geometry.
 */
export function* heaped(pieces: readonly Piece[]): Steps<BufferGeometry> {
    let count = 0;
    for (const { shape } of pieces) {
        count += shape.positions.length / 3;
        yield;
    }
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const tones = new Float32Array(count * 4);
    let corner = 0;
    for (const { shape, matrix, tone, swung } of pieces) {
        const { positions: from, normals: faces } = shape;
        turned.getNormalMatrix(matrix);
        if (swung) {
            swungFacing.getNormalMatrix(swung);
        }
        const corners = from.length / 3;
        for (let index = 0; index < corners; index++) {
            point.fromArray(from, index * 3).applyMatrix4(matrix);
            facing
                .fromArray(faces, index * 3)
                .applyMatrix3(turned)
                .normalize();
            const color = typeof tone === 'function' ? tone(point, facing) : tone;
            if (swung) {
                point.applyMatrix4(swung);
                facing.applyMatrix3(swungFacing).normalize();
            }
            const at = corner * 3;
            positions[at] = point.x;
            positions[at + 1] = point.y;
            positions[at + 2] = point.z;
            normals[at] = facing.x;
            normals[at + 1] = facing.y;
            normals[at + 2] = facing.z;
            const paint = corner * 4;
            tones[paint] = color[0];
            tones[paint + 1] = color[1];
            tones[paint + 2] = color[2];
            tones[paint + 3] = color[3] ?? 1;
            if (++corner % CORNERS_AT_ONCE === 0) {
                yield;
                // Others may have reckoned with it meanwhile.
                turned.getNormalMatrix(matrix);
                if (swung) {
                    swungFacing.getNormalMatrix(swung);
                }
            }
        }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    geometry.setAttribute('color', new BufferAttribute(tones, 4));
    yield;
    geometry.computeBoundingSphere();
    return geometry;
}
