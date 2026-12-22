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

/**
 * How long the passes of a picture may take (ms). A picture may be older than what it shows for a second at the most;
 * the rest of it is for what is built anew and for the picture to be written and read.
 */
export const TIME_FOR_PASSES = 600;
