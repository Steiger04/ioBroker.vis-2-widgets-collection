/**
 * What an entry of the Zeitpunkte reads from its state: a Bezugspunkt, or why it has none (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointReading
 * @remarks
 * Each Deutung has its reader; the Deutung `zeitpunkt` reads its value in the stored form ({@link
 * module:DateTimePointsCollectionWidget/momentForms}). Whatever does not read by its settings is unreadable („–“), and
 * so is an entry whose Deutung or form this reading does not know: nothing is guessed. Waiting for the state and its
 * absence are the family's rule (`lib/datetime/missing`), above this reading. A Bezugspunkt that needs the widget's
 * zone or „now“ stays as read, and becomes a moment only where it is shown ({@link
 * module:DateTimePointsCollectionWidget/pointReference}). Pure.
 */
import type { PointEntry } from '../lib/datetime/pointsFields';
import { readMoment } from './momentForms';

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
    /** A calendar day, counted from 1 January 1970: it counts days, and is over only once it has ended. */
    | { readonly kind: 'day'; readonly day: number }
    /**
     * A time on the clock of the widget's zone: a calendar day and the time after its midnight in ms, on the clock
     * (a moment once the zone is known).
     */
    | { readonly kind: 'clock'; readonly day: number; readonly time: number }
    /** A time of day in ms after midnight on the clock: its next occurrence in the widget's zone, without weekdays. */
    | { readonly kind: 'timeOfDay'; readonly time: number }
    /** The source reports nothing: the quiet word, no failure. */
    | { readonly kind: 'leer' }
    /** Its value does not read by its settings. */
    | { readonly kind: 'unlesbar' }
    /** It has no data point: set up without a source. */
    | { readonly kind: 'ohneQuelle' };

/** An entry whose value does not read. */
const UNREADABLE: PointReading = { kind: 'unlesbar' };

/** The reader of each Deutung this version knows. */
const READERS: Readonly<Record<string, (entry: PointEntry, state: PointState) => PointReading>> = {
    zeitpunkt: readMoment,
};

/**
 * The Bezugspunkt of an entry.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @returns The Bezugspunkt, that the source reports nothing, or that the entry is unreadable.
 */
export function readPoint(entry: PointEntry, state: PointState): PointReading {
    return Object.hasOwn(READERS, entry.deutung) ? READERS[entry.deutung](entry, state) : UNREADABLE;
}
