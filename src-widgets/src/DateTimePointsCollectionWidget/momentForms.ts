/**
 * The value of an entry with the Deutung `zeitpunkt`, read in its stored form (ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/momentForms
 * @remarks
 * The forms and the Leer-Regel are the family's (`lib/datetime/valueForms`); what the entry adds is where it reads
 * and why it does not. From the comment the entry reads `c` instead of `val`, always as ISO: a comment that is
 * missing or no ISO text leaves it unreadable. A missing form, a form of a later version and a value that does not
 * read in its form leave the entry unreadable, each named as such. Pure.
 */
import type { PointEntry } from '../lib/datetime/pointsFields';
import { isKnownForm, readInForm, readIso, reportsNothing } from '../lib/datetime/valueForms';
import { unreadable, type PointReading, type PointState } from './pointReading';

/** The source reports nothing. */
const EMPTY: PointReading = { kind: 'leer' };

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
    return readInForm(state.val, form) ?? unreadable({ cause: 'form', value: state.val, form });
}
