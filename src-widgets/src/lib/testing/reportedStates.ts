/**
 * States as the host holds them, for the tests of what a widget reads.
 *
 * @module lib/testing/reportedStates
 */
import { PRUEFMOMENT } from './deviceClock';

/**
 * What the host holds of states.
 *
 * @param states - Their values by id.
 * @param ts - When they were written; by default at the Prüfmoment.
 * @returns The host's values (`<id>.val`, `<id>.ts`).
 */
export const reportedStates = (states: Record<string, unknown>, ts = PRUEFMOMENT): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, ts],
        ]),
    );
