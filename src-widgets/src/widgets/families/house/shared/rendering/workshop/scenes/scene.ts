/**
 * A scene as the workshop builds it: parts under a light, seen from where the eye is.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/scene
 */
import type { Rect } from '../../../drawing/places';
import type { Eye } from '../../pictureSpace';
import type { Steps } from '../../studio/pictureOrder';
import type { Kit, Three } from '../kit/Kit';
import type { Lamp } from '../look/lampLight';
import type { Light } from '../look/light';

/**
 * A part of a scene that is built for itself. The workshop keeps it for the next picture as long as its key is the same,
 * so a lamp that is turned on builds one window anew and not the house.
 */
export interface Part {
    /** Its kind, then everything it is built from. */
    readonly key: string;
    /** Builds it, laid down after every step. */
    readonly build: (kit: Kit) => Steps<void>;
    /** Where it stands and how many times as large, where it is built around 0/0/0 in measures of its own. */
    readonly stands?: { readonly at: Three; readonly size: number };
    /** Whether it is built mirrored: left and right change sides about the 0 it is built around, wherever that stands. */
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

/**
 * A part that is built around 0/0/0, somewhere else.
 *
 * @param part - The part.
 * @param stands - Where it stands, and how many times as large.
 * @param stands.at - Its foot.
 * @param stands.size - Its size.
 * @returns It there.
 */
export const placed = (part: Part, { at, size }: NonNullable<Part['stands']>): Part => ({
    ...part,
    key: `${part.key} at ${JSON.stringify([at, size])}`,
    stands: { at, size },
});

/**
 * A part built mirrored, about the 0 it is built around.
 *
 * @param part - The part.
 * @returns It.
 */
export const mirrored = (part: Part): Part => ({ ...part, key: `${part.key} mirrored`, isMirrored: true });
