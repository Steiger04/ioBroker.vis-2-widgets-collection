/**
 * The workshop: makes the pictures of the Studio. Everything of three is behind it, and it is loaded only when the first
 * picture is asked for.
 *
 * @module widgets/families/house/shared/rendering/workshop/workshop
 * @remarks
 * It keeps the parts of the last scene (`Part.key`): the next picture mostly differs in one lamp. The picture it gives
 * back is a picture as any other and does not need the workshop any more.
 */
import { Group, InstancedMesh, Mesh } from 'three';

import type { FinishedPicture, Steps, Workshop } from '../studio/pictureOrder';
import { Darkroom } from './darkroom';
import { Kit } from './kit/Kit';
import { forgetShapes } from './kit/shapes';
import { Surfaces } from './kit/surfaces';
import { sceneOf } from './scenes';
import type { Part } from './scenes/scene';

/** A start for the scattered numbers of a part that only its key decides. */
const startOf = (key: string): number =>
    [...key.split(' ', 1)[0]].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 2147483000, 7) + 1;

/** Gives back the shapes of a part; its surfaces go on to serve others. */
function disposePart(part: Group): void {
    part.traverse(one => {
        if (one instanceof Mesh) {
            one.geometry.dispose();
        }
        if (one instanceof InstancedMesh) {
            one.dispose();
        }
    });
}

/** The canvas as a picture that needs no canvas. */
const printed = (canvas: HTMLCanvasElement): Promise<FinishedPicture> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            image => (image ? resolve({ image }) : reject(new Error('The picture could not be written'))),
            // Ten times as fast as WebP, and the picture is not kept anywhere.
            'image/jpeg',
            0.95,
        );
    });

/**
 * Opens a workshop. It takes hold of the graphics chip with the first picture; where that fails, making it throws.
 *
 * @returns The workshop.
 */
export function openWorkshop(): Workshop {
    const surfaces = new Surfaces();
    let darkroom: Darkroom | undefined;
    let kept = new Map<string, Group>();

    function* build(parts: readonly Part[], detail: number): Steps<Group> {
        const scene = new Group();
        const next = new Map<string, Group>();
        for (const { key: name, build: buildPart } of parts) {
            const key = `${name} ${detail}`;
            let part = kept.get(key);
            if (!part) {
                const kit = new Kit(surfaces, startOf(name), detail);
                yield* buildPart(kit);
                part = yield* kit.finish();
                // Kept at once: a picture that is given up leaves what it has built to the next one.
                kept.set(key, part);
                yield;
            }
            next.set(key, part);
            scene.add(part);
        }
        kept.forEach((part, key) => next.has(key) || disposePart(part));
        kept = next;
        return scene;
    }

    /** Gives back the graphics chip. What is built stays; it is copied over again when it is needed. */
    function rest(): void {
        forgetShapes();
        kept.forEach(disposePart);
        surfaces.dispose();
        darkroom?.dispose();
        darkroom = undefined;
    }

    return {
        *make({ scene, cutout, pixels }, effort) {
            const { parts, light, eye, lamps } = sceneOf(scene);
            surfaces.lampsOn(lamps, light.lamps);
            const built = yield* build(parts, effort.detail);
            darkroom ??= new Darkroom();
            yield;
            return (yield* darkroom.expose({ built, light, eye, cutout, pixels }, effort)) ?? printed(darkroom.canvas);
        },
        rest,
        close: () => {
            rest();
            kept.clear();
        },
    };
}
