/**
 * The value of an entry with the Deutung `zeitpunkt`, read in its stored form (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/momentForms
 * @remarks
 * The forms and the Leer-Regel are the family's (`widgets/families/datetime/shared/valueForms`); what the entry adds is where it reads
 * and why it does not. From the comment the entry reads `c` instead of `val`, always as ISO: a comment that is
 * missing or no ISO text leaves it unreadable. A pattern with a time also reads a text whose 12 hours end on AM or PM
 * ({@link readTwelveHours}): the mark says which half of the day it means, so nothing is guessed, and the pattern stays
 * that of the 24 hours. Only the Zeitpunkte read it: a Stellwert is written in its form, which knows no AM and PM
 * (ADR-0133), so it stays unreadable there. A missing form, a form of a later version and a value that does not
 * read in its form leave the entry unreadable, each named as such. Pure.
 */
import type { PointEntry } from './pointsFields';
import { isKnownForm, readInForm, readIso, reportsNothing } from '@/widgets/families/datetime/shared/valueForms';
import { unreadable, type PointReading, type PointState } from './pointReading';

/** The source reports nothing. */
const EMPTY: PointReading = { kind: 'leer' };

/** An hour in ms. */
const HOUR = 3_600_000;

/** A text that ends on AM or PM (`04:05 PM`, `4:05 p.m.`): what stands before it, and the letter of the half. */
const TWELVE_HOURS = /^(.*\d)\s*([ap])(?:m|\.m\.)\s*$/i;

/**
 * Reads a text whose time counts 12 hours and ends on AM or PM: the text before the mark in the form, its hour moved to
 * the half of the day the mark names. 12 AM is midnight, 12 PM noon.
 *
 * @param value - The reported value.
 * @param form - The form; only a pattern with a time reads so, ISO text knows no such mark.
 * @returns What it reads as; none without such a mark, a time or an hour from 1 to 12.
 */
function readTwelveHours(value: unknown, form: string): ReturnType<typeof readInForm> {
    const [, text, half] = (form !== 'iso' && typeof value === 'string' && TWELVE_HOURS.exec(value)) || [];
    const read = text === undefined ? undefined : readInForm(text, form);
    if (read?.kind !== 'clock' && read?.kind !== 'timeOfDay') {
        return undefined;
    }
    const hour = Math.floor(read.time / HOUR);
    if (hour < 1 || hour > 12) {
        return undefined;
    }
    const moved = (hour % 12) + (half.toLowerCase() === 'p' ? 12 : 0) - hour;
    return { ...read, time: read.time + moved * HOUR };
}

/**
 * The Bezugspunkt of an entry with the Deutung `zeitpunkt`.
 *
 * @param entry - The entry as the type reads it.
 * @param state - Its state as the host reported it.
 * @returns The Bezugspunkt, that the source reports nothing, or that the entry is unreadable.
 */
export function readMoment(entry: PointEntry, state: PointState): PointReading {
    if (entry.ausKommentar === true) {
        return readIso(state.c) ?? unreadable({ cause: 'kommentar' });
    }
    const { form } = entry;
    if (!form) {
        return unreadable({ cause: 'ohneForm' });
    }
    if (!isKnownForm(form)) {
        return unreadable({ cause: 'unbekannt', setting: form });
    }
    if (reportsNothing(state.val)) {
        return EMPTY;
    }
    return (
        readInForm(state.val, form) ??
        readTwelveHours(state.val, form) ??
        unreadable({ cause: 'form', value: state.val, form })
    );
}
