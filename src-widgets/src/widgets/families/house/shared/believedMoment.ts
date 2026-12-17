/**
 * Whether a moment a device has reported can be said to somebody.
 *
 * @module widgets/families/house/shared/believedMoment
 */

/** How far a value may have changed ahead of this device's clock before the moment is not believed (ms). */
const CLOCK_SKEW = 5 * 60_000;

/**
 * Since when something is so, where that moment can be believed.
 *
 * @param since - When the device says it began (ms).
 * @param now - The current time (ms).
 * @returns The moment; `undefined` where nobody knows it, or where it is still to come.
 */
export const believedMoment = (since: number | undefined, now: number): number | undefined =>
    since !== undefined && since > 0 && since <= now + CLOCK_SKEW ? since : undefined;
