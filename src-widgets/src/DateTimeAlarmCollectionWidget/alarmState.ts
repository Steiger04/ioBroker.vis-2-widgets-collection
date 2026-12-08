/**
 * What the Wecker makes of its Stellwerte (ADR-0136, ADR-0133, ADR-0132, ADR-0143): the Tageszeit it shows, the
 * Wochentage it recurs on, whether it is on, and the words of its two places of a Stellmeldung.
 *
 * @module DateTimeAlarmCollectionWidget/alarmState
 * @remarks
 * Read from the Stellwerte as they stand — the reported value, while being stepped the one given last — and from the
 * stored form. A form that is not one of a Tageszeit, or does not fit its data point, reads nothing and writes
 * nothing (spec „Unbekannte gespeicherte Werte“): the Tageszeit shows as unreadable and loses its ±. Wochentage that
 * are empty or do not read recur on no day, never daily; without a Wochentage state the Wecker recurs daily. Aktiv
 * empty, unreadable or on a data point that takes no truth value counts as if there were none: no „Aus“. Pure, but
 * for the catalog.
 */
import { translate } from '../lib/translate';
import type { Stellmeldung, StellmeldungCandidates } from '../lib/datetime/stellmeldung';
import { stellmeldungOf } from '../lib/datetime/stellmeldung';
import { activeSaysOf, type Stellwert } from '../lib/datetime/stellwerte';
import { fitsDataPoint } from '../lib/datetime/stellwertForms';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import type { TimeSetterValue } from '../lib/datetime/TimeSetter';
import { readActive, readTimeOfDay } from '../lib/datetime/valueForms';
import { readWeekdays, spokenWeekdaysText, weekdaysText } from '../lib/datetime/weekdays';

/** A minute in ms. */
const MINUTE = 60_000;

/** Every Wochentag, 0 = Sunday. */
const DAILY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** No day. */
const NO_DAY: readonly number[] = [];

/** The Tageszeit of the Wecker. */
export interface AlarmTime {
    /** What the Steller and the Hauptanzeige show. */
    readonly value: TimeSetterValue;
    /** Its stored form, when it is one of a Tageszeit and fits the data point; none: nothing is read or written. */
    readonly form: string | undefined;
    /** Whether it has its ±: writable, and a form that fits. */
    readonly operable: boolean;
}

/**
 * The Tageszeit.
 *
 * @param tageszeit - Its Stellwert.
 * @param stored - The stored `tageszeitForm`.
 * @returns What the Wecker shows of it.
 */
export function alarmTimeOf(tageszeit: Stellwert, stored: unknown): AlarmTime {
    const form = typeof stored === 'string' && fitsDataPoint('tageszeit', stored, tageszeit.type) ? stored : undefined;
    const operable = tageszeit.writable && form !== undefined;
    if (tageszeit.status !== 'value') {
        return { value: { kind: 'leer' }, form, operable };
    }
    const read = form === undefined ? undefined : readTimeOfDay(tageszeit.value, form);
    const value: TimeSetterValue =
        read?.kind === 'timeOfDay'
            ? { kind: 'time', minutes: Math.round(read.time / MINUTE) }
            : read?.kind === 'leer'
              ? { kind: 'leer' }
              : { kind: 'unlesbar' };
    return { value, form, operable };
}

/**
 * The whole Uhrzeit as a screen reader reads it: the time by the Stundenformat („06:30“, „6:30 AM“), else „nicht
 * gesetzt“ or „unlesbar“; nothing while it loads.
 *
 * @param time - The Tageszeit.
 * @param loading - Whether its Stellwert still loads.
 * @param format - Language and Stundenformat.
 * @param format.lang - The language.
 * @param format.hours - The stored `stundenformat`.
 * @returns The text; none while it loads.
 */
export function alarmTimeSaid(
    time: AlarmTime,
    loading: boolean,
    { lang, hours }: { readonly lang: string; readonly hours: unknown },
): string | undefined {
    if (loading) {
        return undefined;
    }
    if (time.value.kind === 'time') {
        return formatTimeOfDay(time.value.minutes * MINUTE, { lang, hours, zone: 'UTC' });
    }
    return translate(time.value.kind === 'leer' ? 'datetime_vorlesen_nicht_gesetzt' : 'datetime_vorlesen_unlesbar');
}

/** The Wochentage of the Wecker. */
export interface AlarmDays {
    /** The days it recurs on, 0 = Sunday; none: every day (no Wochentage state); empty: no day. */
    readonly recurs: readonly number[] | undefined;
    /** The days its keys show pressed: none while nothing readable is set. */
    readonly pressed: readonly number[];
    /** Whether it has its keys: writable, and a data point that takes the list. */
    readonly operable: boolean;
    /** The short text, or the Stellmeldung of its place; none while it loads. */
    readonly text: Stellmeldung | undefined;
    /** The short text as read aloud, written out („Montag bis Freitag“); none while there is none. */
    readonly said: string | undefined;
    /** What its place could say: where another place's Stellmeldung joins it, the two are ranked together. */
    readonly candidates: StellmeldungCandidates;
}

/**
 * The Wochentage.
 *
 * @param wochentage - Their Stellwert.
 * @param lang - The language.
 * @param start - The Wochenbeginn, 0 = Sunday.
 * @returns What the Wecker shows of them.
 */
export function alarmDaysOf(wochentage: Stellwert, lang: string, start: number): AlarmDays {
    if (!wochentage.bound) {
        const usual = weekdaysText(DAILY, lang, start);
        return {
            recurs: undefined,
            pressed: NO_DAY,
            operable: false,
            text: { text: usual, tone: 'usual' },
            said: spokenWeekdaysText(DAILY, lang, start),
            candidates: { usual },
        };
    }
    // A state that takes no list (`number`) is no Wochentage state: what it reports does not read (ADR-0132 no. 1–2).
    const fits = fitsDataPoint('wochentage', undefined, wochentage.type);
    const operable = wochentage.writable && fits;
    const read = wochentage.status === 'value' && fits ? readWeekdays(wochentage.value) : undefined;
    const days = read?.kind === 'days' ? read.days : undefined;
    const candidates: StellmeldungCandidates = {
        unreadable: wochentage.status === 'value' && read === undefined && translate('datetime_wecker_tage_unlesbar'),
        notSet: wochentage.status === 'notSet' && translate('datetime_wecker_tage_nicht_gesetzt'),
        ...(days && { usual: weekdaysText(days, lang, start) }),
    };
    return {
        recurs: days ?? NO_DAY,
        pressed: days ?? NO_DAY,
        operable,
        text: stellmeldungOf(candidates),
        said: days && spokenWeekdaysText(days, lang, start),
        candidates,
    };
}

/** Aktiv of the Wecker. */
export interface AlarmActive {
    /** Whether the switch stands: writable, and a data point that takes a truth value. */
    readonly operable: boolean;
    /** Whether the switch stands on. */
    readonly on: boolean;
    /** Whether the Wecker is off: Aktiv reads false. Empty or unreadable is no „Aus“. */
    readonly off: boolean;
    /** What the switch says beside its state: empty or unreadable. */
    readonly says: string | undefined;
}

/**
 * Aktiv.
 *
 * @param aktiv - Its Stellwert.
 * @returns What the Wecker shows of it.
 */
export function alarmActiveOf(aktiv: Stellwert): AlarmActive {
    // A data point that takes no truth value counts as if there were none (ADR-0136 no. 2): never „Aus“.
    const fits = fitsDataPoint('aktiv', undefined, aktiv.type);
    const read = aktiv.status === 'value' && fits ? readActive(aktiv.value) : undefined;
    const on = read?.kind === 'aktiv' && read.on;
    const says = activeSaysOf(aktiv);
    return {
        operable: aktiv.writable && fits,
        on,
        off: read?.kind === 'aktiv' && !read.on,
        says,
    };
}
