/**
 * The pace of operating devices, the same for the house and for the garden: how long a sequence waits, and which tap is
 * none of its own.
 *
 * @module widgets/families/house/shared/tapPace
 */

/** The longest a sequence waits for one device before the next has its turn (ms). */
export const PACE_MS = 400;

/** How long after a tap another one on the same thing is the second of a double tap (ms). */
export const REPEAT_MS = 500;

/**
 * Lets some time pass.
 *
 * @param ms - How long (ms).
 * @returns Settles after it.
 */
export const pause = (ms: number): Promise<void> => new Promise(resolve => void setTimeout(resolve, ms));

/** What was tapped last. */
export interface LastTap {
    /** Whether a tap on some devices is the second of a double tap: one of them was tapped a moment ago. */
    readonly isEchoedBy: (ids: readonly string[]) => boolean;
    /** Takes a tap that counts, with the devices it reaches. */
    readonly take: (ids: readonly string[]) => void;
}

/**
 * Remembers the last tap.
 *
 * @returns The memory; nothing has been tapped yet.
 */
export function createLastTap(): LastTap {
    let at = -Infinity;
    let last: ReadonlySet<string> = new Set();
    return {
        isEchoedBy: ids => performance.now() - at < REPEAT_MS && ids.some(id => last.has(id)),
        take: ids => {
            at = performance.now();
            last = new Set(ids);
        },
    };
}
