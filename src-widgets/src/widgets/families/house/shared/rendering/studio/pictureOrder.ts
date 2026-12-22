/**
 * What the Studio is asked for and what it gives back.
 *
 * @module widgets/families/house/shared/rendering/studio/pictureOrder
 */
import type { BuiltScene } from '../renderable';
import type { Rect } from '../../drawing/places';
import type { BoxSize } from '../pictureSpace';
import type { Effort } from './effort';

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
    /** What of it moves, with nothing around it (`Apart`); none where nothing does. */
    readonly apart?: Blob;
}

/** What comes in the way of a picture: it takes too long with what it may cost, or the browser takes the graphics away. */
export type Setback = 'tooSlow' | 'contextLost';

/** What the graphics of a device lack: WebGL 2 in its browser, or a chip behind it. */
export type GraphicsRefusal = 'noWebGl' | 'noGpu';

/**
 * Why there is no picture: the browser has no WebGL 2, there is no graphics chip behind it, the device is too slow even
 * for the least one, the browser took the graphics away again and again, the workshop could not be loaded, or it could
 * not make the picture.
 */
export type Refusal = GraphicsRefusal | 'notLoaded' | 'failed' | Setback;

/** What the Studio answers: the picture, or why there is none. */
export type StudioAnswer = { readonly picture: FinishedPicture } | { readonly refused: Refusal };

/**
 * Work that can be laid down after every step, so the page stays fluent meanwhile. A step that gives a promise has to
 * wait for something, such as the graphics chip: the work goes on once it is there.
 */
export type Steps<Result> = Generator<void | Promise<void>, Result, void>;

/** Where pictures are made: what is loaded only when the first one is asked for. */
export interface Workshop {
    /**
     * Makes a picture at what it may cost, or says what came in its way. What is begun and not finished costs nothing
     * more once its steps are left.
     */
    readonly make: (order: PictureOrder, effort: Effort) => Steps<Promise<FinishedPicture> | Setback>;
    /** Gives back the graphics chip, and all it holds of it; the next picture takes hold of it again. */
    readonly rest: () => void;
    /** Gives back everything. */
    readonly close: () => void;
}
