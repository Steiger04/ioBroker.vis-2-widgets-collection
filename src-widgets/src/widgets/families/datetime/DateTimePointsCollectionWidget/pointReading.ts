/**
 * What an entry of the Zeitpunkte reads from its state: a Bezugspunkt, or why it has none (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointReading
 * @remarks
 * Each Deutung has its reader. The Deutung `zeitpunkt` reads its value in the stored form ({@link
 * module:widgets/families/datetime/DateTimePointsCollectionWidget/momentForms}). A `restdauer` reads `val` in its unit through the shared
 * grammar's duration (`widgets/families/shared/timeFormat`) and ends at `ts` + duration, which the widget counts down
 * itself; zero or less has run out at `lc`. `aenderung` is the moment of `lc`, `aktualisierung` that of `ts`, whatever
 * the value. A `termin` reads a list of Termine, of which its row shows the next one at a „now“ ({@link
 * module:widgets/families/datetime/DateTimePointsCollectionWidget/pointAppointment}). A Zeitpunkt or a Restdauer whose source reports nothing is
 * empty. Whatever does not read by its settings is unreadable („–“), and so is an entry whose Deutung, form or unit this reading does not know: nothing is guessed.
 * Waiting for the state and its absence are the family's rule (`widgets/families/datetime/shared/missing`), above this reading. A
 * Bezugspunkt that needs the widget's zone or „now“ stays as read, and becomes a moment only where it is shown ({@link
 * module:widgets/families/datetime/DateTimePointsCollectionWidget/pointReference}). Pure.
 */
import { readAppointments, unreadableEntries, type Appointment } from '@/widgets/families/datetime/shared/appointments';
import { isWithoutValue } from '@/widgets/families/datetime/shared/missing';
import type { PointEntry } from './pointsFields';
import { readDuration, type DurationUnit } from '@/widgets/families/shared/timeFormat';
import type { Behind } from './distance';
import { reportsNothing } from '@/widgets/families/datetime/shared/valueForms';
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

/** How far a Restdauer has come against its Gesamtdauer: the share filled is 1 − Rest/Gesamt. */
export interface PointProgress {
    /** The Gesamtdauer in ms, above zero. */
    readonly total: number;
    /** When the Restdauer runs out, in ms; none once it has run out. */
    readonly end?: number;
}

/** Why an entry does not read: what its Ausfallhinweis names. */
export type Unreadable =
    /** Its value does not read in its form, or a Restdauer's in its unit. */
    | { readonly cause: 'form'; readonly value: unknown; readonly form: string }
    /** A Zeitpunkt without a form. */
    | { readonly cause: 'ohneForm' }
    /** A Restdauer without a unit. */
    | { readonly cause: 'ohneEinheit' }
    /** A stored Deutung, unit or form this version does not know. */
    | { readonly cause: 'unbekannt'; readonly setting: string }
    /** A Termin whose data point has no value. */
    | { readonly cause: 'ohneListe' }
    /** A Termin whose value is no list of Termine. */
    | { readonly cause: 'keineListe' }
    /** „aus dem Kommentar“, but the comment is missing or no ISO text. */
    | { readonly cause: 'kommentar' }
    /** The state does not tell when its value last changed (`lc`). */
    | { readonly cause: 'lc' }
    /** The state does not tell when it was last written (`ts`). */
    | { readonly cause: 'ts' };

/**
 * An entry that does not read.
 *
 * @param why - Why.
 * @returns The reading.
 */
export const unreadable = (why: Unreadable): PointReading => ({ kind: 'unlesbar', why });

/** What an entry has to show. */
export type PointReading =
    /**
     * A moment, in ms; behind now worded by its Deutung, „vor …“ unless it says otherwise; with the Fortschritt of a
     * Restdauer whose Gesamtdauer reads.
     */
    | { readonly kind: 'moment'; readonly at: number; readonly behind?: Behind; readonly progress?: PointProgress }
    /** A calendar day, counted from 1 January 1970: it counts days, and is over only once it has ended. */
    | { readonly kind: 'day'; readonly day: number }
    /**
     * A time on the clock of the widget's zone: a calendar day and the time after its midnight in ms, on the clock
     * (a moment once the zone is known).
     */
    | { readonly kind: 'clock'; readonly day: number; readonly time: number }
    /** A time of day in ms after midnight on the clock: its next occurrence in the widget's zone, without weekdays. */
    | { readonly kind: 'timeOfDay'; readonly time: number }
    /**
     * The Termine of a list that hold the Suchwort, when the list was last written, and how many of its entries do not
     * read: which one counts, only a „now“ tells.
     */
    | {
          readonly kind: 'termine';
          readonly appointments: readonly Appointment[];
          readonly written?: number;
          readonly leftOut: number;
      }
    /** A Termin that has begun at a moment and is not over: until when, if it has an end. */
    | {
          readonly kind: 'laeuft';
          readonly since: number;
          readonly until?:
              { readonly kind: 'moment'; readonly at: number } | { readonly kind: 'day'; readonly day: number };
      }
    /** The source reports nothing: the quiet word, no failure. */
    | { readonly kind: 'leer' }
    /** A Restdauer that has run out without a moment: its state carries no `lc`. */
    | { readonly kind: 'fertig'; readonly progress?: PointProgress }
    /** Its value does not read by its settings, and why. */
    | { readonly kind: 'unlesbar'; readonly why: Unreadable }
    /** It has no data point: set up without a source. */
    | { readonly kind: 'ohneQuelle' };

/** A reading that may carry the Fortschritt of a Restdauer. */
type ProgressReading = Extract<PointReading, { kind: 'moment' | 'fertig' }>;

/**
 * Whether a reading may carry a Fortschritt: a moment, or a Restdauer run out without one.
 *
 * @param reading - The reading; none while it waits or is missing.
 * @returns Whether it may.
 */
export const mayCarryProgress = (reading: PointReading | null | undefined): reading is ProgressReading =>
    reading?.kind === 'moment' || reading?.kind === 'fertig';

/** The units of a Restdauer this reading knows. */
const UNITS: readonly string[] = ['ms', 's', 'min', 'h', 'h:mm'] satisfies DurationUnit[];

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

/** The source reports nothing. */
const EMPTY: PointReading = { kind: 'leer' };

/** How an entry of a Deutung reads its state, and the value of its Gesamtdauer. */
type Reader = (entry: PointEntry, state: PointState, total: unknown) => PointReading;

/** The reader of each Deutung this version knows. */
const READERS: Readonly<Record<string, Reader>> = {
    zeitpunkt: readMoment,
    restdauer: readRemaining,
    aenderung: (_entry, state) => readSince('aenderung', state),
    aktualisierung: (_entry, state) => readSince('aktualisierung', state),
    termin: readList,
};

/**
 * The Bezugspunkt of an entry.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @param total - The value of its Gesamtdauer as the host reported it, if any.
 * @returns The Bezugspunkt, that the source reports nothing, or that the entry is unreadable.
 */
export function readPoint(entry: PointEntry, state: PointState, total?: unknown): PointReading {
    return Object.hasOwn(READERS, entry.deutung)
        ? READERS[entry.deutung](entry, state, total)
        : unreadable({ cause: 'unbekannt', setting: entry.deutung });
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
        return unreadable({ cause: deutung === 'aenderung' ? 'lc' : 'ts' });
    }
    return deutung === 'aenderung' ? { kind: 'moment', at, behind: 'seit' } : { kind: 'moment', at };
}

/**
 * The Bezugspunkt of a Restdauer: its end, counted from its report (`ts`); once it reads zero or less, the moment
 * it became so (`lc`), and without one none; a value that reports nothing is empty. With a Gesamtdauer in its unit
 * above zero, its Fortschritt.
 *
 * @param entry - The entry.
 * @param state - Its state.
 * @param total - The value of its Gesamtdauer, if any.
 * @returns The end, or that the entry is unreadable.
 */
function readRemaining(entry: PointEntry, state: PointState, total: unknown): PointReading {
    const { einheit } = entry;
    if (!einheit) {
        return unreadable({ cause: 'ohneEinheit' });
    }
    if (!UNITS.includes(einheit)) {
        return unreadable({ cause: 'unbekannt', setting: einheit });
    }
    const reported = momentOf(state.ts);
    if (reported === undefined) {
        return unreadable({ cause: 'ts' });
    }
    if (reportsNothing(state.val)) {
        return EMPTY;
    }
    const unit = einheit as DurationUnit;
    const left = readDuration(state.val, unit);
    if (left === undefined) {
        return unreadable({ cause: 'form', value: state.val, form: unit });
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

/**
 * The Suchwort of an entry.
 *
 * @param entry - The entry.
 * @param entry.suchwort - As stored.
 * @returns The word, trimmed; empty for every Termin.
 */
export const searchWordOf = ({ suchwort }: Pick<PointEntry, 'suchwort'>): string => String(suchwort ?? '').trim();

/** A text as it is compared: without case, its accents in one spelling. */
const compared = (text: string): string => text.normalize('NFC').toLowerCase();

/**
 * Reads the list of an entry: its Termine whose title holds the Suchwort.
 *
 * @param entry - The entry.
 * @param state - Its state.
 * @returns The Termine, or that the entry is unreadable: without a value, or with one that is no such list.
 */
function readList(entry: PointEntry, state: PointState): PointReading {
    if (isWithoutValue(state.val)) {
        return unreadable({ cause: 'ohneListe' });
    }
    const appointments = readAppointments(state.val);
    if (!appointments) {
        return unreadable({ cause: 'keineListe' });
    }
    const word = compared(searchWordOf(entry));
    return {
        kind: 'termine',
        appointments: appointments.filter(({ title }) => compared(title).includes(word)),
        written: momentOf(state.ts),
        leftOut: unreadableEntries(state.val) ?? 0,
    };
}
