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

import type { FinishedPicture, PictureOrder, Steps, Workshop } from '../studio/pictureOrder';
import { Darkroom, type Effort } from './darkroom';
import { Kit } from './kit/Kit';
import { Surfaces } from './kit/surfaces';
import { sceneOf } from './scenes';
import type { Part } from './scenes/scene';

/** What a picture may cost on every device so far. */
const FULL: Effort = { passes: 48, shadows: [2048, 1024] };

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

/** The canvas as a picture that needs no canvas. Taken at once: with the next frame the canvas is empty again. */
const printed = (canvas: HTMLCanvasElement): Promise<FinishedPicture> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            image => (image ? resolve({ image }) : reject(new Error('The picture could not be written'))),
            'image/webp',
            0.95,
        );
    });

/**
 * Opens a workshop. It takes hold of the graphics chip; where that fails, it throws.
 *
 * @param effort - What a picture may cost.
 * @returns The workshop.
 */
export function openWorkshop(effort = FULL): Workshop {
    const darkroom = new Darkroom(effort);
    const surfaces = new Surfaces();
    let kept = new Map<string, Group>();

    function* build(parts: readonly Part[]): Steps<Group> {
        const scene = new Group();
        const next = new Map<string, Group>();
        for (const { key, build: buildPart } of parts) {
            let part = kept.get(key);
            if (!part) {
                const kit = new Kit(surfaces, startOf(key));
                yield* buildPart(kit);
                part = kit.finish();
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

    return {
        *make({ scene, cutout, pixels }: PictureOrder) {
            const { parts, light, eye, lamps } = sceneOf(scene);
            surfaces.lampsOn(lamps, light.lamps);
            const built = yield* build(parts);
            yield* darkroom.expose({ built, light, eye, cutout, pixels });
            if (darkroom.isLost) {
                throw new Error('The graphics context was lost');
            }
            return printed(darkroom.canvas);
        },
        close: () => {
            kept.forEach(disposePart);
            kept.clear();
            surfaces.dispose();
            darkroom.dispose();
        },
    };
}
