/**
 * How the Zeitraum reads its Stellwerte (ADR-0137, ADR-0132, ADR-0136): Von and Bis by the Art and their stored
 * forms, the Wochentage of Tageszeiten, and whether Aktiv is off.
 *
 * @module DateTimePeriodCollectionWidget/periodReading
 * @remarks
 * Nothing is guessed: an Art this version does not know, a form that is not one of the Art or does not fit the type
 * of the data point, and a value that does not read in its form leave an end unreadable — it is shown, never
 * written. An unbound end and one that reports nothing are empty (nicht gesetzt). Wochentage that do not read run
 * on no day, never daily; bound and empty ones run on no day as well. Aktiv that is empty or does not read counts as
 * if there were none: never „aus“ (ADR-0143). Pure.
 */
import { ART_KINDS } from '../lib/datetime/periodFields';
import type { StellwertStatus } from '../lib/datetime/stellwerte';
import { fitsDataPoint, isFormOf } from '../lib/datetime/stellwertForms';
import { readActive, readCalendarDay, readMoment, readTimeOfDay } from '../lib/datetime/valueForms';
import { readWeekdays, takesWeekdays } from '../lib/datetime/weekdays';
import { isArt, type PeriodEnd } from './periodLage';

/** A Stellwert as the reading sees it. */
export interface ReadStellwert {
    readonly status: StellwertStatus;
    readonly value: unknown;
    /** The `common.type` of its data point, as picked; none while it is not known. */
    readonly type: unknown;
}

const LEER: PeriodEnd = { kind: 'leer' };
const UNLESBAR: PeriodEnd = { kind: 'unlesbar' };

/**
 * One end of a Zeitraum as it reads.
 *
 * @param art - The stored Art.
 * @param end - The Stellwert of the end.
 * @param form - Its stored form.
 * @param zone - The widget's zone; none while it is not known.
 * @returns The end.
 */
export function readPeriodEnd(art: unknown, end: ReadStellwert, form: unknown, zone: string | undefined): PeriodEnd {
    if (end.status === 'unbound' || end.status === 'notSet') {
        return LEER;
    }
    if (end.status === 'loading') {
        return { kind: 'laedt' };
    }
    if (!isArt(art)) {
        return UNLESBAR;
    }
    const kind = ART_KINDS[art];
    const stored = typeof form === 'string' ? form : '';
    if (!isFormOf(kind, stored) || !fitsDataPoint(kind, stored, end.type)) {
        return UNLESBAR;
    }
    if (kind === 'kalendertag') {
        const read = readCalendarDay(end.value, stored);
        return read?.kind === 'day' ? { kind: 'day', day: read.day } : read ? LEER : UNLESBAR;
    }
    if (kind === 'tageszeit') {
        const read = readTimeOfDay(end.value, stored);
        return read?.kind === 'timeOfDay' ? { kind: 'time', time: read.time } : read ? LEER : UNLESBAR;
    }
    const read = readMoment(end.value, stored, zone);
    if (read) {
        return read.kind === 'moment' ? { kind: 'moment', at: read.at } : LEER;
    }
    // A time on the clock of a zone not known yet reads once the zone is known.
    return zone === undefined && readMoment(end.value, stored, 'UTC') ? { kind: 'ohneZone' } : UNLESBAR;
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
export function readPeriodWeekdays(art: unknown, wochentage: ReadStellwert): PeriodWeekdays {
    if (art !== 'tageszeiten' || wochentage.status === 'unbound') {
        return { unreadable: false, loading: false };
    }
    if (wochentage.status === 'loading') {
        return { unreadable: false, loading: true };
    }
    if (wochentage.status === 'notSet') {
        return { days: [], unreadable: false, loading: false };
    }
    const read =
        wochentage.type === undefined || takesWeekdays(wochentage.type) ? readWeekdays(wochentage.value) : undefined;
    if (!read) {
        return { days: [], unreadable: true, loading: false };
    }
    return { days: read.kind === 'days' ? read.days : [], unreadable: false, loading: false };
}

/** The types an Aktiv is read and written in (ADR-0136). */
const ACTIVE_TYPES: readonly unknown[] = ['boolean', 'mixed'];

/**
 * Aktiv as the Zeitraum reads it: on, off, or as if there were none (unbound, empty, unreadable, a type it does not
 * take).
 *
 * @param aktiv - The Stellwert of Aktiv.
 * @returns `true` on, `false` off, none as if there were none.
 */
export function readPeriodActive(aktiv: ReadStellwert): boolean | undefined {
    if (aktiv.status !== 'value' || (aktiv.type !== undefined && !ACTIVE_TYPES.includes(aktiv.type))) {
        return undefined;
    }
    const read = readActive(aktiv.value);
    return read?.kind === 'aktiv' ? read.on : undefined;
}
