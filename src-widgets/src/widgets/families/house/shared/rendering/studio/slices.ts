/**
 * Long work in short slices, so the page stays fluent meanwhile.
 *
 * @module widgets/families/house/shared/rendering/studio/slices
 */
import type { Steps } from './pictureOrder';

/** How the work is cut. */
export interface Slicing {
    /** The clock (ms). */
    readonly now: () => number;
    /** Gives the page its turn. */
    readonly pause: () => Promise<void>;
    /** How long a slice may take (ms). A step that takes longer is a slice of its own. */
    readonly slice: number;
}

/** The turn of the page: a message comes after what waits already, and unlike a timer it is not held back. */
const pageTurn = (): Promise<void> =>
    new Promise(resolve => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => {
            port1.close();
            resolve();
        };
        port2.postMessage(null);
    });

const BY_THE_PAGE: Slicing = { now: () => performance.now(), pause: pageTurn, slice: 12 };

/**
 * Does the work, from the next turn of the page on. It is laid down when a slice is full, and while it has to wait for something.
 *
 * @param steps - The work.
 * @param signal - Gives it up.
 * @param slicing - How it is cut.
 * @param slicing.now - The clock.
 * @param slicing.pause - Gives the page its turn.
 * @param slicing.slice - How long a slice may take.
 * @returns What comes of it; nothing where it was given up.
 */
export async function inSlices<Result>(
    steps: Steps<Result>,
    signal: AbortSignal,
    { now, pause, slice }: Slicing = BY_THE_PAGE,
): Promise<Result | undefined> {
    // Whatever led to the work, such as loading it, is a slice of its own.
    let wait: Promise<unknown> | undefined = pause();
    let end = 0;
    for (;;) {
        if (wait) {
            await wait;
            if (signal.aborted) {
                steps.return(undefined as never);
                return undefined;
            }
            end = now() + slice;
        }
        const { done, value } = steps.next();
        if (done) {
            return value;
        }
        wait = value ?? (now() >= end ? pause() : undefined);
    }
}
