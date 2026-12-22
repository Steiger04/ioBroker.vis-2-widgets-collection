/**
 * What a picture may cost: from what is good on a strong device to what a weak one still makes in time (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/studio/effort
 */

/** What a picture may cost. */
export interface Effort {
    /** How many passes it is the mean of. */
    readonly passes: number;
    /** The edge of the shadow maps in pixels: of the sun, and of the sky. */
    readonly shadows: readonly [sun: number, dome: number];
    /** The most pixels a pass has; a larger picture is made smaller and stretched. */
    readonly pixels: number;
    /** How much there is of what comes in great numbers, and how round things are: 1 for all of it. */
    readonly detail: number;
}

/** From the best to the least. A device that is too slow for one takes the next; after the last it is too slow. */
export const EFFORTS: readonly Effort[] = [
    { passes: 48, shadows: [2048, 1024], pixels: 4_000_000, detail: 1 },
    { passes: 24, shadows: [1024, 512], pixels: 800_000, detail: 0.5 },
    { passes: 16, shadows: [1024, 512], pixels: 400_000, detail: 0.25 },
];

/** How long nothing may change before the next picture is asked for (ms). */
export const PAUSE = 120;

/** When a picture that is not true any more begins to give way to the drawn one (ms). */
export const LATE_AFTER = 800;

/** How long a finished picture takes until the page has it at hand (ms). */
const LOADING = 30;

/** How long a picture may take, from its first step until it is written (ms): the next one is seen in time then. */
export const TIME_FOR_PICTURE = LATE_AFTER - PAUSE - LOADING;

/**
 * How long the passes of a picture may take (ms), which is known after the first ones; with the rest of the work it is
 * the whole of it that counts (`Punctuality`).
 */
export const TIME_FOR_PASSES = 600;
