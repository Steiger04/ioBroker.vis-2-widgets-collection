/**
 * How the Zeitraum reads its Stellwerte (ADR-0137, ADR-0132, ADR-0136): Von and Bis as ends of its Art, the Wochentage
 * of Tageszeiten, and whether Aktiv is off.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodReading
 * @remarks
 * The handles read each Stellwert by its Art in its stored form (`widgets/families/datetime/shared/stellwerte`); this module gives the
 * Zeitraum's meaning of what they read. Nothing is guessed: an Art this version does not know, a form that is not one
 * of the Art or does not fit the type of the data point, and a value that does not read in its form leave an end
 * unreadable — it is shown, never written. An unbound end and one that reports nothing are empty (nicht gesetzt).
 * Wochentage that do not read run on no day, never daily; bound and empty ones run on no day as well. Aktiv that is
 * empty, does not read or sits on a data point that takes no truth value counts as if there were none: never „aus“
 * (ADR-0143). Pure.
 */
import type { FormKind } from '@/widgets/families/datetime/shared/stellwertForms';
import type { Stellwert } from '@/widgets/families/datetime/shared/stellwerte';
import type { PeriodEnd } from './periodLage';

/** A Stellwert as the reading sees it: where it stands, and what its handle read. */
export type ReadStellwert<A extends 'wochentage' | 'aktiv' | FormKind> = Pick<Stellwert<A>, 'status' | 'read'>;

const LEER: PeriodEnd = { kind: 'leer' };
const UNLESBAR: PeriodEnd = { kind: 'unlesbar' };

/**
 * One end of a Zeitraum as it reads.
 *
 * @param end - The Stellwert of the end, read by the Art of the Zeitraum.
 * @returns The end.
 */
export function readPeriodEnd(end: ReadStellwert<FormKind>): PeriodEnd {
    if (end.status === 'unbound' || end.status === 'notSet') {
        return LEER;
    }
    if (end.status === 'loading') {
        return { kind: 'laedt' };
    }
    const { read } = end;
    switch (read?.kind) {
        case 'day':
            return { kind: 'day', day: read.day };
        case 'timeOfDay':
            return { kind: 'time', time: read.time };
        case 'moment':
            return { kind: 'moment', at: read.at };
        // A time on the clock of a zone not known yet reads once the zone is known.
        case 'ohneZone':
            return { kind: 'ohneZone' };
        case 'leer':
            return LEER;
        default:
            return UNLESBAR;
    }
}

/** The Wochentage of Tageszeiten as the Lage reads them. */
export interface PeriodWeekdays {
    /** The chosen days, 0 = Sunday; none: every day. Empty: no day. */
    readonly days?: readonly number[];
    /** They do not read: the Lage runs on no day and the Stellmeldung says so. */
    readonly unreadable: boolean;
    /** Their value is still awaited. */
    readonly loading: boolean;
}

/**
 * The Wochentage of a Zeitraum.
 *
 * @param art - The stored Art: only Tageszeiten have Wochentage.
 * @param wochentage - The Stellwert of the Wochentage.
 * @returns How the Lage reads them.
 */
export function readPeriodWeekdays(art: unknown, wochentage: ReadStellwert<'wochentage'>): PeriodWeekdays {
    if (art !== 'tageszeiten' || wochentage.status === 'unbound') {
        return { unreadable: false, loading: false };
    }
    if (wochentage.status === 'loading') {
        return { unreadable: false, loading: true };
    }
    if (wochentage.status === 'notSet') {
        return { days: [], unreadable: false, loading: false };
    }
    const { read } = wochentage;
    if (!read) {
        return { days: [], unreadable: true, loading: false };
    }
    return { days: read.kind === 'days' ? read.days : [], unreadable: false, loading: false };
}

/**
 * Aktiv as the Zeitraum reads it: on, off, or as if there were none (unbound, empty, unreadable, a type it does not
 * take).
 *
 * @param aktiv - The Stellwert of Aktiv.
 * @returns `true` on, `false` off, none as if there were none.
 */
export function readPeriodActive(aktiv: ReadStellwert<'aktiv'>): boolean | undefined {
    const { read } = aktiv;
    return read?.kind === 'aktiv' ? read.on : undefined;
}
