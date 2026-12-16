/**
 * What a writing type of the family finds about one of its Stellwerte for the panel (ADR-0142 no. 9, ADR-0143): the
 * one statement of the note under the Stellwert's field.
 *
 * @module widgets/families/datetime/shared/stellwertNote
 * @remarks
 * In this order, the first that says something (spec „Attributpanel“):
 * 1. **Does not fit**, at once: a stored setting that decides how the Stellwert reads and that this version does not
 *    know (a form without a token, the Zeitraum's `art`, a Wochentage form); a form that is no form of the kind; a form
 *    or an Aktiv state whose data point's type does not take it — each time „nothing is written“. A statement on the
 *    operation (Aktiv: „Beim Ändern einschalten“ without an Aktiv that can be written) stands here too.
 * 2. **Unreadable value**, after the family's five seconds: Tageszeit, Kalendertag and Zeitpunkt in the words of the
 *    Zeitpunkte' note (stage 2), Wochentage and Aktiv in their own.
 * 3. **Missing data point**, mild: told once the Stellwert has waited its five seconds without a state.
 *
 * Empty is no statement, nor „nicht gespeichert“ (a runtime event at the widget). Each line names the Stellwert.
 * The handle of the Stellwert tells it from its own reading (`useStellwert`): whether its value reads is the handle's,
 * so the panel and the widget never judge it apart (ADR-0142 Nachtrag 2026-12-08 no. 1); here only the words.
 */
import { translate } from '@/core/util/translate';
import { outageLine, valueInLine } from './listOutage';
import { useReportedEach } from '@/widgets/families/shared/missing';
import { STELLWERT_LABELS, useTellStellwertNote, type StellwertName, type StellwertNotes } from './stellwertFields';
import { FORM_OFFERS, fitsDataPoint, isFormOf, type StellwertArt } from './stellwertForms';
import type { StellwertStatus } from './stellwerte';
import { isKnownForm } from './valueForms';

/** A Stellwert as its note reads it: as bound and reported, with its data point's type. */
export interface NotedStellwert {
    readonly bound: boolean;
    readonly status: StellwertStatus;
    /** Bound, and no state arrived within the five seconds. */
    readonly missing: boolean;
    /** The value as reported; while being stepped, the value given last. */
    readonly value: unknown;
    /** It reports a value, and the handle does not read it in its Art and form. */
    readonly unreadable: boolean;
    /** The `common.type` of the bound data point, as picked. */
    readonly type: unknown;
}

/** What the note of a Stellwert is found from: the handle's reading (`widgets/families/datetime/shared/stellwerte`). */
export interface StellwertNoteSources {
    readonly stellwert: NotedStellwert;
    /** What it is read as; none: nothing can be told of its value (an Art this version does not know). */
    readonly kind: StellwertArt | undefined;
    /** Its stored form: for a Tageszeit, a Kalendertag or a Zeitpunkt; for Wochentage the one the handle reads. */
    readonly form?: unknown;
    /** What a form has to fit, in words: the Art of the Zeitraum, else the Stellwert. */
    readonly kindName?: string;
    /** A stored setting that decides how it reads and that this version does not know, as stored. */
    readonly unknownSetting?: string;
    /** A statement on its operation, the whole text; stands at once, after a form or type that does not fit. */
    readonly operation?: string | false;
}

/** Whether this version knows a stored form: one a Stellwert is offered (`minuten` among them), or a known one. */
const knowsForm = (form: string): boolean =>
    Object.values(FORM_OFFERS).some(offers => offers.includes(form)) || isKnownForm(form);

/** A reported value as a line names it: a text as it stands, anything else as JSON. */
const valueText = (value: unknown): string => valueInLine(typeof value === 'string' ? value : JSON.stringify(value));

/**
 * What does not fit of Wochentage: a form this version does not know, else a type that does not take the form — for
 * the list in the words of a list, for the codes in those of a form (ADR-0132 Nachtrag 2026-12-11).
 *
 * @param form - The form, as the handle reads it; none: a `liste`.
 * @param type - The data point's `common.type`.
 * @returns The words after the Stellwert; none where it fits.
 */
function weekdaysMisfitOf(form: string | undefined, type: unknown): string | undefined {
    if (form !== undefined && !isFormOf('wochentage', form)) {
        return translate('datetime_ausfall_eintrag_unbekannt', form);
    }
    if (fitsDataPoint('wochentage', form, type)) {
        return undefined;
    }
    return form === undefined || form === 'liste'
        ? translate('datetime_ausfall_typ_wochentage', String(type))
        : translate('datetime_ausfall_form_typ', form, String(type));
}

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
    if (kind === 'aktiv') {
        return fitsDataPoint(kind, undefined, stellwert.type)
            ? undefined
            : translate('datetime_ausfall_typ_aktiv', type);
    }
    if (kind === 'wochentage') {
        return weekdaysMisfitOf(typeof form === 'string' ? form : undefined, stellwert.type);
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
 * Why a reported value does not read, where its form and type fit: as the handle read it.
 *
 * @param sources - What the note is found from.
 * @returns The words after the Stellwert; none where it reads or reports nothing.
 */
function unreadableOf(sources: StellwertNoteSources): string | undefined {
    const { stellwert, kind, form } = sources;
    if (!stellwert.unreadable || kind === undefined) {
        return undefined;
    }
    const { value } = stellwert;
    if (kind === 'wochentage') {
        return translate('datetime_ausfall_wochentage_unlesbar', valueText(value));
    }
    if (kind === 'aktiv') {
        return translate('datetime_ausfall_aktiv_unlesbar', valueText(value));
    }
    return translate('datetime_ausfall_eintrag_form', valueText(value), String(form));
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
