/**
 * What a writing type of the family finds about one of its Stellwerte for the panel (ADR-0142 no. 9, ADR-0143): the
 * one statement of the note under the Stellwert's field.
 *
 * @module lib/datetime/stellwertNote
 * @remarks
 * In this order, the first that says something (spec „Attributpanel“):
 * 1. **Does not fit**, at once: a stored setting that decides how the Stellwert reads and that this version does not
 *    know (a form without a token, the Zeitraum's `art`); a form that is no form of the kind; a form or a Wochentage
 *    or Aktiv state whose data point's type does not take it — each time „nothing is written“. A statement on the
 *    operation (Aktiv: „Beim Ändern einschalten“ without an Aktiv that can be written) stands here too.
 * 2. **Unreadable value**, after the family's five seconds: Tageszeit, Kalendertag and Zeitpunkt in the words of the
 *    Zeitpunkte' note (stage 2), Wochentage and Aktiv in their own.
 * 3. **Missing data point**, mild: told once the Stellwert has waited its five seconds without a state.
 *
 * Empty is no statement, nor „nicht gespeichert“ (a runtime event at the widget). Each line names the Stellwert.
 * The handle of the Stellwert tells it from its own reading (`useStellwert`); what reads here only tells whether the
 * value reads in its form, and never decides what the widget shows.
 */
import { translate } from '../translate';
import { outageLine, valueInLine } from './listOutage';
import { useReportedEach } from './missing';
import { STELLWERT_LABELS, useTellStellwertNote, type StellwertName, type StellwertNotes } from './stellwertFields';
import { FORM_OFFERS, fitsDataPoint, isFormOf, type FormKind, type StellwertKind } from './stellwertForms';
import type { StellwertStatus } from './stellwerte';
import { isKnownForm, readActive, readCalendarDay, readMoment, readTimeOfDay } from './valueForms';
import { readWeekdays } from './weekdays';

/** A Stellwert as its note reads it: as bound and reported, with its data point's type. */
export interface NotedStellwert {
    readonly bound: boolean;
    readonly status: StellwertStatus;
    /** Bound, and no state arrived within the five seconds. */
    readonly missing: boolean;
    /** The value as reported; while being stepped, the value given last. */
    readonly value: unknown;
    /** The `common.type` of the bound data point, as picked. */
    readonly type: unknown;
}

/** What the note of a Stellwert is found from: the handle's reading (`lib/datetime/stellwerte`). */
export interface StellwertNoteSources {
    readonly stellwert: NotedStellwert;
    /** What it is read as; none: nothing can be told of its value (an Art this version does not know). */
    readonly kind: StellwertKind | undefined;
    /** Its stored form: for a Tageszeit, a Kalendertag or a Zeitpunkt. */
    readonly form?: unknown;
    /** What a form has to fit, in words: the Art of the Zeitraum, else the Stellwert. */
    readonly kindName?: string;
    /** A stored setting that decides how it reads and that this version does not know, as stored. */
    readonly unknownSetting?: string;
    /** A statement on its operation, the whole text; stands at once, after a form or type that does not fit. */
    readonly operation?: string | false;
}

/** Whether a value reads in a form of a kind: the zone does not matter for that, so a Zeitpunkt reads in UTC. */
const READS: Readonly<Record<FormKind, (value: unknown, form: string) => unknown>> = {
    tageszeit: readTimeOfDay,
    kalendertag: readCalendarDay,
    zeitpunkt: (value, form) => readMoment(value, form, 'UTC'),
};

/** Whether this version knows a stored form: one a Stellwert is offered (`minuten` among them), or a known one. */
const knowsForm = (form: string): boolean =>
    Object.values(FORM_OFFERS).some(offers => offers.includes(form)) || isKnownForm(form);

/** A reported value as a line names it: a text as it stands, anything else as JSON. */
const valueText = (value: unknown): string => valueInLine(typeof value === 'string' ? value : JSON.stringify(value));

/**
 * What does not fit, told at once.
 *
 * @param sources - What the note is found from.
 * @returns The words after the Stellwert; none where everything fits.
 */
function misfitOf(sources: StellwertNoteSources): string | undefined {
    const { stellwert, kind, form, kindName, unknownSetting } = sources;
    if (unknownSetting !== undefined) {
        return translate('datetime_ausfall_eintrag_unbekannt', unknownSetting);
    }
    if (kind === undefined) {
        return undefined;
    }
    const type = String(stellwert.type);
    if (kind === 'wochentage' || kind === 'aktiv') {
        return fitsDataPoint(kind, undefined, stellwert.type)
            ? undefined
            : translate(`datetime_ausfall_typ_${kind}`, type);
    }
    const stored = typeof form === 'string' ? form : '';
    if (stored === '') {
        return translate('datetime_ausfall_eintrag_ohne_form');
    }
    if (!knowsForm(stored)) {
        return translate('datetime_ausfall_eintrag_unbekannt', stored);
    }
    if (!isFormOf(kind, stored)) {
        return translate('datetime_ausfall_form_passt_nicht', stored, kindName ?? '');
    }
    return fitsDataPoint(kind, stored, stellwert.type)
        ? undefined
        : translate('datetime_ausfall_form_typ', stored, type);
}

/**
 * Why a reported value does not read, where its form and type fit.
 *
 * @param sources - What the note is found from.
 * @returns The words after the Stellwert; none where it reads or reports nothing.
 */
function unreadableOf(sources: StellwertNoteSources): string | undefined {
    const { stellwert, kind, form } = sources;
    if (stellwert.status !== 'value' || kind === undefined) {
        return undefined;
    }
    const { value } = stellwert;
    if (kind === 'wochentage') {
        return readWeekdays(value) ? undefined : translate('datetime_ausfall_wochentage_unlesbar', valueText(value));
    }
    if (kind === 'aktiv') {
        return readActive(value) ? undefined : translate('datetime_ausfall_aktiv_unlesbar', valueText(value));
    }
    const stored = String(form);
    return READS[kind](value, stored)
        ? undefined
        : translate('datetime_ausfall_eintrag_form', valueText(value), stored);
}

/**
 * What the note of a Stellwert could say, before any waiting.
 *
 * @param name - The Stellwert.
 * @param sources - What the note is found from.
 * @returns Each statement as its line; the unreadable value still has to wait.
 */
export function stellwertFindings(name: StellwertName, sources: StellwertNoteSources): Required<StellwertNotes> {
    const line = (why: string): string => outageLine(translate(STELLWERT_LABELS[name]), why);
    if (!sources.stellwert.bound) {
        return { formPasstNicht: sources.operation ?? false, unlesbar: false, fehlt: false };
    }
    const misfit = misfitOf(sources);
    const unreadable = misfit === undefined ? unreadableOf(sources) : undefined;
    return {
        formPasstNicht: (misfit !== undefined && line(misfit)) || (sources.operation ?? false),
        unlesbar: unreadable !== undefined && line(unreadable),
        fehlt: sources.stellwert.missing && line(translate('datetime_ausfall_stellwert_fehlt')),
    };
}

/**
 * Tells the panel the note of a Stellwert: what does not fit at once, an unreadable value once it has stood the
 * family's five seconds (anew for a new form), a missing data point once the Stellwert has waited them.
 *
 * @param name - The Stellwert.
 * @param sources - What the note is found from.
 */
export function useStellwertNote(name: StellwertName, sources: StellwertNoteSources): void {
    const findings = stellwertFindings(name, sources);
    const [waited] = useReportedEach<true>(findings.unlesbar ? [[`unlesbar ${String(sources.form)}`, undefined]] : []);
    useTellStellwertNote(name, { ...findings, unlesbar: waited === null && findings.unlesbar });
}
