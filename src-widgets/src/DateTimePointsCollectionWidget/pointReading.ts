/**
 * What an entry of the Zeitpunkte reads from its state: a Bezugspunkt, or why it has none (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointReading
 * @remarks
 * The Deutung `zeitpunkt` reads `val` in the stored form: `timestamp` (below 10¹¹ seconds, else ms) or `iso`, through
 * the shared time-format grammar (`lib/widgetFamily/timeFormat`). Whatever does not read in the stored form is
 * unreadable („–“), and so is an entry whose Deutung or form this reading does not know: nothing is guessed. Waiting
 * for the state and its absence are the family's rule (`lib/datetime/missing`), above this reading. Pure.
 */
import { readTimeFormat } from '../lib/widgetFamily/timeFormat';
import type { PointEntry } from '../lib/datetime/pointsFields';

/** The fields of a state an entry may read, as the host holds them. */
export interface PointState {
    readonly val?: unknown;
    /** When it was last written, in ms. */
    readonly ts?: unknown;
    /** When its value last changed, in ms. */
    readonly lc?: unknown;
    /** Its comment. */
    readonly c?: unknown;
}

/** What an entry has to show. */
export type PointReading =
    /** A moment, in ms. */
    | { readonly kind: 'moment'; readonly at: number }
    /** Its value does not read by its settings. */
    | { readonly kind: 'unlesbar' }
    /** It has no data point: set up without a source. */
    | { readonly kind: 'ohneQuelle' };

/** The forms of a moment this reading knows. */
const MOMENT_FORMS: readonly string[] = ['timestamp', 'iso'];

/** An entry whose value does not read. */
const UNREADABLE: PointReading = { kind: 'unlesbar' };

/**
 * The Bezugspunkt of an entry.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @returns The moment, or that the entry is unreadable.
 */
export function readPoint(entry: PointEntry, state: PointState): PointReading {
    if (entry.deutung !== 'zeitpunkt' || !MOMENT_FORMS.includes(entry.form ?? '')) {
        return UNREADABLE;
    }
    const read = readTimeFormat(state.val, entry.form ?? '');
    return read && 'moment' in read ? { kind: 'moment', at: read.moment } : UNREADABLE;
}
