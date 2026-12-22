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
import type { Rect } from '../../drawing/places';
import type { BoxSize } from '../pictureSpace';
import { Darkroom } from './darkroom';
import { Kit } from './kit/Kit';
import { forgetShapes } from './kit/shapes';
import { Surfaces } from './kit/surfaces';
import { sceneOf } from './scenes';
import type { Part } from './scenes/scene';

/** A start for the scattered numbers of a part: its kind alone decides (`partOf`), not what it is built from or where it stands. */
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

/**
 * The canvas as a picture that needs no canvas. JPEG is ten times as fast as WebP, and the picture is not kept anywhere;
 * one with nothing around it has to be a PNG, and is small.
 */
const printed = (canvas: HTMLCanvasElement, type: 'image/jpeg' | 'image/png' = 'image/jpeg'): Promise<Blob> =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            image => (image ? resolve(image) : reject(new Error('The picture could not be written'))),
            type,
            0.95,
        );
    });

/** The size of a part of a picture that is made for itself: as sharp as the picture. */
const pixelsOf = (part: Rect, { cutout, pixels }: Pick<PictureOrder, 'cutout' | 'pixels'>): BoxSize => ({
    width: Math.max(1, Math.round((part.width / cutout.width) * pixels.width)),
    height: Math.max(1, Math.round((part.height / cutout.height) * pixels.height)),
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

    /**
     * Builds everything a picture is made of, each list of parts for itself.
     *
     * @yields {void} After every step.
     */
    function* build(lists: readonly (readonly Part[])[], detail: number): Steps<Group[]> {
        const next = new Map<string, Group>();
        const scenes: Group[] = [];
        for (const parts of lists) {
            scenes.push(yield* buildOne(parts, detail, next));
        }
        kept.forEach((part, key) => next.has(key) || disposePart(part));
        kept = next;
        return scenes;
    }

    function* buildOne(parts: readonly Part[], detail: number, next: Map<string, Group>): Steps<Group> {
        const scene = new Group();
        for (const { key: name, build: buildPart, stands, isMirrored } of parts) {
            const key = `${name} ${detail}`;
            let part = kept.get(key);
            if (!part) {
                const kit = new Kit(surfaces, startOf(name), detail);
                yield* buildPart(kit);
                part = yield* kit.finish();
                const { at = [0, 0, 0], size = 1 } = stands ?? {};
                part.position.set(at[0], at[1], at[2]);
                part.scale.set(isMirrored ? -size : size, size, size);
                // Kept at once: a picture that is given up leaves what it has built to the next one.
                kept.set(key, part);
                yield;
            }
            next.set(key, part);
            scene.add(part);
        }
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
            const { parts, light, eye, lamps, lampScale, apart } = sceneOf(scene);
            surfaces.lampsOn(lamps, light.lamps, lampScale);
            const [built, moving] = yield* build([parts, apart?.parts ?? []], effort.detail);
            darkroom ??= new Darkroom();
            yield;
            const setback = yield* darkroom.expose({ built, light, eye, cutout, pixels }, effort);
            if (setback) {
                return setback;
            }
            const image = printed(darkroom.canvas);
            if (!apart) {
                return image.then((one): FinishedPicture => ({ image: one }));
            }
            // Whoever waits for both hears of it below, but only once the second one is made.
            image.catch(() => undefined);
            yield;
            const own = { cutout: apart.cutout, pixels: pixelsOf(apart.cutout, { cutout, pixels }) };
            const second = yield* darkroom.expose({ built: moving, light, eye, ...own, isAlone: true }, effort);
            return (
                second ??
                Promise.all([image, printed(darkroom.canvas, 'image/png')]).then(([one, other]): FinishedPicture => ({
                    image: one,
                    apart: other,
                }))
            );
        },
        rest,
        close: () => {
            rest();
            kept.clear();
        },
    };
}
