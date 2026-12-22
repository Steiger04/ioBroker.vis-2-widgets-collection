/** The building kit: what is put costs nothing until it is put together, and that is cut into steps. */
import type { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { later } from './heap';
import { Kit, type Leaf } from './Kit';
import { Surfaces } from './surfaces';

const TRIANGLE = { positions: new Float32Array(9), normals: new Float32Array(9) };

const leaf: Leaf = { at: [0, 0, 0], facing: [0, 0, 1], size: 1, tone: [1, 1, 1] };

describe('the building kit', () => {
    it('works out shapes and leaves only when it puts them together, step by step', () => {
        const book: string[] = [];
        const shaped = (name: string): ReturnType<typeof later> =>
            later(() => {
                book.push(name);
                return TRIANGLE;
            });
        const kit = new Kit(new Surfaces(), 1);
        kit.put(shaped('one'), [0, 0, 0], '#ffffff');
        kit.put(shaped('two'), [0, 0, 0], '#ffffff');
        kit.leaves(
            'leaf',
            (function* grow() {
                book.push('leaf');
                yield leaf;
            })(),
        );
        expect(book).toEqual([]);

        const steps = kit.finish();
        const inSteps: number[] = [];
        for (let before = 0; !steps.next().done; before = book.length) {
            inSteps.push(book.length - before);
        }
        expect(book).toEqual(['leaf', 'one', 'two']);
        expect(Math.max(...inSteps)).toBe(1);
    });

    it('makes fewer leaves with less detail, which cover as much', () => {
        const grown = (detail: number): InstancedMesh => {
            const kit = new Kit(new Surfaces(), 1, detail);
            kit.leaves(
                'leaf',
                Array.from({ length: 100 }, () => leaf),
            );
            const steps = kit.finish();
            for (;;) {
                const { done, value } = steps.next();
                if (done) {
                    return value.children[0] as InstancedMesh;
                }
            }
        };
        const covered = (mesh: InstancedMesh): number => {
            const [x, y, z] = mesh.instanceMatrix.array;
            return mesh.count * (x * x + y * y + z * z);
        };
        expect(grown(1).count).toBe(100);
        expect(grown(0.25).count).toBe(25);
        expect(covered(grown(0.25))).toBeCloseTo(covered(grown(1)), 3);
    });
});
