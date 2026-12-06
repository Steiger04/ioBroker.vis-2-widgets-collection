/**
 * What an entry of the Zeitpunkte reads from its state: a Bezugspunkt, or why it has none (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/pointReading
 * @remarks
 * The Deutung `zeitpunkt` reads `val` in the stored form: `timestamp` (below 10¹¹ seconds, else ms) or `iso`, through
 * the shared time-format grammar (`lib/widgetFamily/timeFormat`). A `restdauer` reads `val` in its unit through the
 * same grammar's duration and ends at `ts` + duration, which the widget counts down itself; zero or less has run out
 * at `lc`. `aenderung` is the moment of `lc`, `aktualisierung` that of `ts`, whatever the value. Whatever does not
 * read by its settings is unreadable („–“), and so is an entry whose Deutung, form or unit this reading does not
 * know: nothing is guessed. Waiting for the state and its absence are the family's rule (`lib/datetime/missing`),
 * above this reading. Pure.
 */
import { readDuration, readTimeFormat, type DurationUnit } from '../lib/widgetFamily/timeFormat';
import type { PointEntry } from '../lib/datetime/pointsFields';
import type { Behind } from './pointDistance';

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

/** How far a Restdauer has come against its Gesamtdauer: the share filled is 1 − Rest/Gesamt. */
export interface PointProgress {
    /** The Gesamtdauer in ms, above zero. */
    readonly total: number;
    /** When the Restdauer runs out, in ms; none once it has run out. */
    readonly end?: number;
}

/** What an entry has to show. */
export type PointReading =
    /**
     * A moment, in ms; behind now worded by its Deutung, „vor …“ unless it says otherwise; with the Fortschritt of a
     * Restdauer whose Gesamtdauer reads.
     */
    | { readonly kind: 'moment'; readonly at: number; readonly behind?: Behind; readonly progress?: PointProgress }
    /** A Restdauer that has run out without a moment: its state carries no `lc`. */
    | { readonly kind: 'fertig'; readonly progress?: PointProgress }
    /** Its value does not read by its settings. */
    | { readonly kind: 'unlesbar' }
    /** It has no data point: set up without a source. */
    | { readonly kind: 'ohneQuelle' };

/** The forms of a moment this reading knows. */
const MOMENT_FORMS: readonly string[] = ['timestamp', 'iso'];

/** The units of a Restdauer this reading knows. */
const UNITS: readonly string[] = ['s', 'min', 'h', 'h:mm'] satisfies DurationUnit[];

/** How each Deutung words its Bezugspunkt behind now. */
const BEHIND: Readonly<Record<string, Behind>> = {
    zeitpunkt: 'vor',
    restdauer: 'fertig',
    aenderung: 'seit',
    aktualisierung: 'vor',
};

/**
 * How an entry words its Bezugspunkt behind now, by its Deutung.
 *
 * @param deutung - The stored Deutung.
 * @returns The word; none for a Deutung this version does not know.
 */
export const behindOf = (deutung: string | undefined): Behind | undefined =>
    deutung !== undefined && Object.hasOwn(BEHIND, deutung) ? BEHIND[deutung] : undefined;

/** An entry whose value does not read. */
const UNREADABLE: PointReading = { kind: 'unlesbar' };

/**
 * The Bezugspunkt of an entry.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @param total - The value of its Gesamtdauer as the host reported it, if any.
 * @returns The moment, or that the entry is unreadable.
 */
export function readPoint(entry: PointEntry, state: PointState, total?: unknown): PointReading {
    if (entry.deutung === 'restdauer') {
        return readRemaining(entry, state, total);
    }
    if (entry.deutung === 'aenderung' || entry.deutung === 'aktualisierung') {
        return readSince(entry.deutung, state);
    }
    if (entry.deutung !== 'zeitpunkt' || !MOMENT_FORMS.includes(entry.form ?? '')) {
        return UNREADABLE;
    }
    const read = readTimeFormat(state.val, entry.form ?? '');
    return read && 'moment' in read ? { kind: 'moment', at: read.moment } : UNREADABLE;
}

/** A field of a state as a moment: a finite number of ms, else none. */
const momentOf = (field: unknown): number | undefined =>
    typeof field === 'number' && Number.isFinite(field) ? field : undefined;

/**
 * The Bezugspunkt of „seit …“: the last change of the state's value (`lc`), worded „seit …“, or its last update
 * (`ts`), worded „vor …“ — whatever the value, `null` too.
 *
 * @param deutung - `aenderung` or `aktualisierung`.
 * @param state - The state.
 * @returns The moment, or that the entry is unreadable.
 */
function readSince(deutung: 'aenderung' | 'aktualisierung', state: PointState): PointReading {
    const at = momentOf(deutung === 'aenderung' ? state.lc : state.ts);
    if (at === undefined) {
        return UNREADABLE;
    }
    return deutung === 'aenderung' ? { kind: 'moment', at, behind: 'seit' } : { kind: 'moment', at };
}

/**
 * The Bezugspunkt of a Restdauer: its end, counted from its report (`ts`); once it reads zero or less, the moment
 * it became so (`lc`), and without one none. With a Gesamtdauer in its unit above zero, its Fortschritt.
 *
 * @param entry - The entry.
 * @param state - Its state.
 * @param total - The value of its Gesamtdauer, if any.
 * @returns The end, or that the entry is unreadable.
 */
function readRemaining(entry: PointEntry, state: PointState, total: unknown): PointReading {
    const reported = momentOf(state.ts);
    if (!UNITS.includes(entry.einheit ?? '') || reported === undefined) {
        return UNREADABLE;
    }
    const unit = entry.einheit as DurationUnit;
    const left = readDuration(state.val, unit);
    if (left === undefined) {
        return UNREADABLE;
    }
    const whole = entry.gesamtdauer ? readDuration(total, unit) : undefined;
    const progress = (end?: number): { progress?: PointProgress } =>
        whole !== undefined && whole > 0
            ? { progress: end === undefined ? { total: whole } : { total: whole, end } }
            : {};
    if (left > 0) {
        return { kind: 'moment', at: reported + left, behind: 'fertig', ...progress(reported + left) };
    }
    const ranOut = momentOf(state.lc);
    return ranOut === undefined
        ? { kind: 'fertig', ...progress() }
        : { kind: 'moment', at: ranOut, behind: 'fertig', ...progress() };
}
