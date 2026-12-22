/**
 * A scene as the workshop builds it: parts under a light, seen from where the eye is.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/scene
 */
import type { Rect } from '../../../drawing/places';
import type { Eye } from '../../pictureSpace';
import type { Steps } from '../../studio/pictureOrder';
import type { Kit } from '../kit/Kit';
import type { Lamp } from '../look/lampLight';
import type { Light } from '../look/light';

/**
 * A part of a scene that is built for itself. The workshop keeps it for the next picture as long as its key is the same,
 * so a lamp that is turned on builds one window anew and not the house.
 */
export interface Part {
    /** Which part it is and everything it is built from. */
    readonly key: string;
    /** Builds it, laid down after every step. */
    readonly build: (kit: Kit) => Steps<void>;
    /** Whether it stands mirrored: its left on the right side of the scene, at the same distance from 0. */
    readonly isMirrored?: true;
}

/**
 * What of a scene moves: made into a picture of its own with nothing around it, in the same light, so the page can move
 * it over the other one without a new picture.
 */
export interface Apart {
    readonly parts: readonly Part[];
    /** The part of the picture's plane it is seen in. */
    readonly cutout: Rect;
}

/** A scene. */
export interface Scene {
    readonly eye: Eye;
    readonly light: Light;
    /** The lamps that are on, as far as their light falls out of the house. */
    readonly lamps: readonly Lamp[];
    /** How many units of the scene are one of its lamps, where it is built larger than the drawing. */
    readonly lampScale?: number;
    readonly parts: readonly Part[];
    readonly apart?: Apart;
}

/**
 * Names a kind of part by what it is built from.
 *
 * @param kind - The kind.
 * @param build - Builds one.
 * @returns Makes a part of what it is built from; that has to be plain data, as it is its key.
 */
export const partOf =
    <From extends readonly unknown[]>(kind: string, build: (kit: Kit, ...from: From) => Steps<void>) =>
    (...from: From): Part => ({ key: `${kind} ${JSON.stringify(from)}`, build: kit => build(kit, ...from) });
