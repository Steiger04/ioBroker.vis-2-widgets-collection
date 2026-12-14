/**
 * The stored forms of the Stellwerte: what a Stellwert writes in its form, and when a form fits its data point
 * (ADR-0133, ADR-0137, ADR-0132, ADR-0136). Shared by the writing types of the family (ADR-0122 Nachtrag).
 *
 * @module widgets/families/datetime/shared/stellwertForms
 * @remarks
 * The form decides what is written, never the object's type (ADR-0133 no. 2): a Tageszeit as clock digits without a
 * zone, in 24 hours and whole minutes; a Kalendertag as its digits without a zone, or as `tag` — the midnight it
 * starts with in the widget's zone; a Zeitpunkt in whole minutes, its pattern on the clock of the widget's zone;
 * Wochentage as a normalised JSON list or as BYDAY codes; Aktiv as a truth value. A `tag` and a Zeitpunkt are not
 * written without a known zone. Where the form does not fit the data point's type ({@link fitsDataPoint}), or a
 * conversion of the Schreibkette would change the value on its way, nothing is written. Each written value reads back
 * unchanged by the readers of `widgets/families/datetime/shared/valueForms` and `widgets/families/datetime/shared/weekdays`. Pure.
 */
import isNumber from '@/core/util/isNumber';
import { patternText } from '@/widgets/families/shared/timeFormat';
import { dateOf, startOfDay } from './calendarDay';
import { isCalendarDayForm, isMomentForm, isTimeOfDayForm } from './valueForms';
import { isWeekdaysForm, takesWeekdays, WEEKDAYS_FORMS, writeWeekdays } from './weekdays';
import { clockAt } from './zoneClock';

/** A minute in ms. */
const MINUTE = 60_000;

/** A day in ms. */
const DAY = 86_400_000;

/** What a user set for a Stellwert. */
export type SetValue =
    /** A Tageszeit: ms after midnight on the clock. */
    | { readonly kind: 'tageszeit'; readonly time: number }
    /** A Kalendertag, counted from 1 January 1970. */
    | { readonly kind: 'kalendertag'; readonly day: number }
    /** A Zeitpunkt, in ms. */
    | { readonly kind: 'zeitpunkt'; readonly at: number }
    /** Wochentage, 0 = Sunday. */
    | { readonly kind: 'wochentage'; readonly days: readonly number[] }
    /** Aktiv: on or off. */
    | { readonly kind: 'aktiv'; readonly on: boolean };

/** The Stellwerte that have a stored form. */
type FormSet = Extract<SetValue, { kind: 'tageszeit' | 'kalendertag' | 'zeitpunkt' }>;

/** Where a value goes: the stored form and the type of the data point. */
export interface WriteTarget {
    readonly form?: string;
    readonly type?: unknown;
    /** The IANA name of the widget's zone; none while it is not known. */
    readonly zone?: string;
}

/** What a Stellwert writes into a state. */
export type Written = string | number | boolean;

/** The forms that write a number; every other form writes text. */
const NUMBER_FORMS: readonly string[] = ['minuten', 'tag', 'timestamp'];

/** The Art of a Stellwert: what its value means and how it is read (Tageszeit, Kalendertag, Zeitpunkt, Wochentage, Aktiv). */
export type StellwertArt = SetValue['kind'];

/** The kinds of Stellwert with a stored form of a time: Tageszeit, Kalendertag, Zeitpunkt. */
export type FormKind = FormSet['kind'];

/** The Arten of Stellwert with a stored form: those of a time, and Wochentage (ADR-0132 Nachtrag 2026-12-11). */
export type FormArt = FormKind | 'wochentage';

/** Whether a stored form is one of an Art (ADR-0133, ADR-0137, ADR-0132). */
const FORM_OF: Readonly<Record<FormArt, (form: string) => boolean>> = {
    tageszeit: isTimeOfDayForm,
    kalendertag: isCalendarDayForm,
    zeitpunkt: isMomentForm,
    wochentage: isWeekdaysForm,
};

/**
 * Whether a stored form is one of a kind of Stellwert: one this version reads and writes for it.
 *
 * @param kind - The kind with a form.
 * @param form - The stored form.
 * @returns Whether it is.
 */
export const isFormOf = (kind: FormArt, form: string): boolean => FORM_OF[kind](form);

/** The forms the panel offers per kind, in the order of the spec (ADR-0142 no. 4); any other text is a pattern. */
export const FORM_OFFERS: Readonly<Record<FormArt, readonly string[]>> = {
    tageszeit: ['HH:mm', 'HH:mm:ss', 'minuten'],
    kalendertag: ['YYYY-MM-DD', 'DD.MM.YYYY', 'tag'],
    zeitpunkt: ['iso', 'timestamp', 'YYYY-MM-DD HH:mm'],
    wochentage: WEEKDAYS_FORMS,
};

/** The form a pick stores per kind by the type alone: for a `number` state, and for every other one. */
const PREFILLED: Readonly<Record<FormArt, { readonly number: string; readonly other: string }>> = {
    tageszeit: { number: 'minuten', other: 'HH:mm' },
    kalendertag: { number: 'tag', other: 'YYYY-MM-DD' },
    zeitpunkt: { number: 'timestamp', other: 'iso' },
    // A number state takes no Wochentage; the panel tells it.
    wochentage: { number: 'liste', other: 'liste' },
};

/** A picked data point as far as the hint table reads it: its id and its object's `common.type`. */
export interface PickedPoint {
    readonly id?: unknown;
    readonly type?: unknown;
}

/** A row of the hint table: the kind it is for, whether a data point is one, and the form it prefills. */
interface FormHint {
    readonly kind: FormArt;
    readonly matches: (id: string, type: unknown) => boolean;
    readonly form: string;
}

/** Text a Tageszeit with seconds goes into: alexa2 keeps `string`, a script may use `mixed`. */
const TEXT_TYPES: readonly unknown[] = ['string', 'mixed'];

/**
 * The hint table of the Stellwerte (ADR-0142 Nachtrag 2026-12-11, after the Zeitpunkte' one of ADR-0131): the
 * first row that matches the object wins, else the form by the type. It recognises a data point by its object,
 * never by the adapter namespace of its id (ADR-0120 Nachtrag „Testgrundlage“). A row for another kind or data
 * point is one more entry here.
 */
const FORM_HINTS: readonly FormHint[] = [
    // The time of an alexa2 alarm or reminder: `06:30:00`.
    {
        kind: 'tageszeit',
        matches: (id, type) => /\.(?:Alarm|Reminder)\.[^.]+\.time$/.test(id) && TEXT_TYPES.includes(type),
        form: 'HH:mm:ss',
    },
    // The weekdays of an alexa2 alarm: `MO,TU,WE,TH,FR`.
    { kind: 'wochentage', matches: id => id.endsWith('.recurringDays'), form: 'kuerzel' },
];

/**
 * The form the pick of a data point stores (ADR-0142 no. 5 with its Nachtrag 2026-12-11): the first row of the
 * {@link FORM_HINTS hint table} that matches the object, else by its type alone — `number` → `minuten` / `tag` /
 * `timestamp`, any other → `HH:mm` / `YYYY-MM-DD` / `iso`.
 *
 * @param kind - The kind with a form.
 * @param point - The picked data point.
 * @param point.id - Its id.
 * @param point.type - Its object's `common.type`.
 * @returns The form.
 */
export function prefilledForm(kind: FormArt, { id, type }: PickedPoint): string {
    const hinted = FORM_HINTS.find(hint => hint.kind === kind && typeof id === 'string' && hint.matches(id, type));
    return hinted?.form ?? (type === 'number' ? PREFILLED[kind].number : PREFILLED[kind].other);
}

/**
 * Whether a Stellwert in its form fits the type of its data point (spec „Was in den States landet“): a pattern or
 * `iso` into `string` and `mixed`, `minuten`, `tag` and `timestamp` into `number` and `mixed`, Wochentage as
 * `liste` (also without a form) into `string`, `json`, `array` and `mixed` and as `kuerzel` into `string` and
 * `mixed`, Aktiv into `boolean` and `mixed`. A form that is not one of the kind never fits; a type that is not known
 * yet does not count against a form.
 *
 * @param kind - The kind of Stellwert.
 * @param form - Its stored form; Aktiv has none, Wochentage without one are a `liste`.
 * @param type - The data point's `common.type`.
 * @returns Whether it does; where it does not, nothing is written.
 */
export function fitsDataPoint(kind: StellwertArt, form: string | undefined, type: unknown): boolean {
    if (kind === 'aktiv') {
        return type === undefined || type === 'boolean' || type === 'mixed';
    }
    if (kind === 'wochentage') {
        const weekdaysForm = form ?? 'liste';
        return isWeekdaysForm(weekdaysForm) && (type === undefined || takesWeekdays(type, weekdaysForm));
    }
    if (form === undefined || !isFormOf(kind, form)) {
        return false;
    }
    return type === undefined || type === 'mixed' || type === (NUMBER_FORMS.includes(form) ? 'number' : 'string');
}

/**
 * Whether a value reaches its state as it was written: the Schreibkette turns text into `true`, `false` or a
 * number for a `mixed` state (`convertToOidType` in `core/state/useValueState`), which would change it (ADR-0133 no. 2).
 *
 * @param value - The written value.
 * @param type - The data point's `common.type`.
 * @returns Whether no conversion on the way changes it.
 */
const survivesConversion = (value: Written, type: unknown): boolean =>
    type !== 'mixed' || typeof value !== 'string' || !(/^(true|false)$/i.test(value) || isNumber(value));

/**
 * A Tageszeit in its form: a pattern as text in 24 hours, every token zero-padded, `ss` as `00`; `minuten` a
 * number 0–1439. Whole minutes.
 */
function writtenTimeOfDay(time: number, form: string): Written | undefined {
    if (!isTimeOfDayForm(form) || time < 0 || time >= DAY) {
        return undefined;
    }
    const minutes = Math.floor(time / MINUTE);
    if (form === 'minuten') {
        return minutes;
    }
    return patternText({ hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0 }, form);
}

/**
 * A Kalendertag in its form: a pattern as the day's digits, without a zone; `tag` as the midnight the day starts
 * with in the widget's zone, in ms (right after it where the clocks skip it), and not without a known zone.
 */
function writtenCalendarDay(day: number, form: string, zone: string | undefined): Written | undefined {
    if (!isCalendarDayForm(form)) {
        return undefined;
    }
    if (form === 'tag') {
        return zone === undefined ? undefined : startOfDay(day, zone);
    }
    const date = dateOf(day);
    return patternText({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }, form);
}

/**
 * A Zeitpunkt in its form, in whole minutes: `timestamp` in ms, `iso` in UTC with `Z`, a pattern on the clock of
 * the widget's zone. Not without a known zone.
 */
function writtenMoment(at: number, form: string, zone: string | undefined): Written | undefined {
    if (!isMomentForm(form) || zone === undefined) {
        return undefined;
    }
    const whole = Math.floor(at / MINUTE) * MINUTE;
    if (form === 'timestamp') {
        return whole;
    }
    if (form === 'iso') {
        return new Date(whole).toISOString();
    }
    const clock = new Date(clockAt(whole, zone));
    return patternText(
        {
            year: clock.getUTCFullYear(),
            month: clock.getUTCMonth() + 1,
            day: clock.getUTCDate(),
            hour: clock.getUTCHours(),
            minute: clock.getUTCMinutes(),
            second: 0,
        },
        form,
    );
}

/** A set value in its form. */
function writtenIn(set: FormSet, form: string, zone: string | undefined): Written | undefined {
    switch (set.kind) {
        case 'tageszeit':
            return writtenTimeOfDay(set.time, form);
        case 'kalendertag':
            return writtenCalendarDay(set.day, form, zone);
        case 'zeitpunkt':
            return writtenMoment(set.at, form, zone);
    }
}

/**
 * What a Stellwert writes into its data point.
 *
 * @param set - What the user set.
 * @param target - Where it goes.
 * @param target.form - The stored form; Aktiv has none, Wochentage without one are a `liste`.
 * @param target.type - The data point's `common.type`.
 * @param target.zone - The IANA name of the widget's zone; none while it is not known.
 * @returns The value; none where nothing is to be written.
 */
export function writtenValue(set: SetValue, { form, type, zone }: WriteTarget): Written | undefined {
    if (!fitsDataPoint(set.kind, form, type)) {
        return undefined;
    }
    let value: Written | undefined;
    if (set.kind === 'aktiv') {
        value = set.on;
    } else if (set.kind === 'wochentage') {
        value = writeWeekdays(set.days, form);
    } else {
        value = form === undefined ? undefined : writtenIn(set, form, zone);
    }
    return value !== undefined && survivesConversion(value, type) ? value : undefined;
}
