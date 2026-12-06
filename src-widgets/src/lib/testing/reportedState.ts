/**
 * One state as the host holds it with every field a widget may read: its value, when it was written and changed,
 * its comment and its quality — for the tests of what the Zeitpunkte read (ADR-0131).
 *
 * @module lib/testing/reportedState
 * @remarks
 * Beside `lib/testing/reportedStates`, which holds `val` and `ts` of several states for the Tagesblick's tests.
 */
import { PRUEFMOMENT } from './deviceClock';

/** The fields of a state; each one left `undefined` is not reported at all. */
export interface ReportedStateFields {
    readonly val?: unknown;
    /** When it was last written, in ms; at the Prüfmoment by default. */
    readonly ts?: number;
    /** When its value last changed, in ms; at the Prüfmoment by default. */
    readonly lc?: number;
    /** Its comment; none by default. */
    readonly c?: string;
    readonly q?: number;
}

/**
 * What the host holds of one state.
 *
 * @param id - The id of the state.
 * @param fields - Its fields; `ts` and `lc` are the Prüfmoment unless set (to `undefined`: not reported).
 * @returns The host's values (`<id>.val`, `<id>.ts`, `<id>.lc`, `<id>.c`, `<id>.q`).
 */
export function reportedState(id: string, fields: ReportedStateFields): Record<string, unknown> {
    const all: Record<string, unknown> = { ts: PRUEFMOMENT, lc: PRUEFMOMENT, ...fields };
    return Object.fromEntries(
        Object.entries(all)
            .filter(([, value]) => value !== undefined)
            .map(([field, value]) => [`${id}.${field}`, value]),
    );
}
