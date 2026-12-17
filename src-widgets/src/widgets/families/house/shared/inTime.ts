/**
 * A time limit for an answer of ioBroker: the host's connection sets none.
 *
 * @module widgets/families/house/shared/inTime
 */
import { ANSWER_TIMEOUT_MS } from './houseWatch';

/** What {@link inTime} rejects with when an answer does not come. */
export const NO_ANSWER = new Error('noAnswer');

/**
 * An answer, or {@link NO_ANSWER} after a time.
 *
 * @param answer - The answer.
 * @param limit - The time (ms).
 * @returns The answer.
 */
export function inTime<T>(answer: Promise<T>, limit: number = ANSWER_TIMEOUT_MS): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    const late = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(NO_ANSWER), limit);
    });
    return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}
