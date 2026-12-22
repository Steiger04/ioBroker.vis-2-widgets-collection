/**
 * What the Studio is asked for and what it gives back.
 *
 * @module widgets/families/house/shared/rendering/studio/pictureOrder
 */
import type { BuiltScene } from '../renderable';
import type { Rect } from '../../drawing/places';
import type { BoxSize } from '../pictureSpace';

/** A picture that is to be made. Plain data: the same order makes the same picture. */
export interface PictureOrder {
    readonly scene: BuiltScene;
    /** The part of the picture's plane that is to be seen. */
    readonly cutout: Rect;
    /** Its size in pixels of the device. */
    readonly pixels: BoxSize;
}

/** A finished picture. It stands for itself: nothing of the Studio has to live on for it to be shown. */
export interface FinishedPicture {
    readonly image: Blob;
}

/**
 * Why there is no picture: the browser has no WebGL 2, there is no graphics chip behind it, the workshop could not be
 * loaded, or it could not make the picture.
 */
export type Refusal = 'noWebGl' | 'noGpu' | 'notLoaded' | 'failed';

/** What the Studio answers: the picture, or why there is none. */
export type StudioAnswer = { readonly picture: FinishedPicture } | { readonly refused: Refusal };

/** Work that can be laid down after every step, so the page stays fluent meanwhile. */
export type Steps<Result> = Generator<void, Result, void>;

/** Where pictures are made: what is loaded only when the first one is asked for. */
export interface Workshop {
    /** Makes a picture; what is begun and not finished costs nothing more once its steps are left. */
    readonly make: (order: PictureOrder) => Steps<Promise<FinishedPicture>>;
    /** Gives back what it holds of the graphics chip. */
    readonly close: () => void;
}
