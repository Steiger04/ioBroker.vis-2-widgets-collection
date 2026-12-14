/**
 * The fields of the Zeitpunkte, the fields of their entries, and how the type reads its data from them.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own content (`entries`), then its one source, the clock, last `display` —
 * and carry a field with a default each: the host folds a group without one and drops its fields.
 *
 * The entries are a Nummernliste (ADR-0121): entry n stores its fields as `<name>{n}`, the number before every
 * suffix (`warnschwelle{n}Einheit`), counted by `eintragAnzahl`; the list field of the family edits them
 * (`widgets/families/datetime/shared/listFields`). Each entry reads one state by one of five Deutungen (ADR-0131); its data point and
 * its Gesamtdauer are numbered id fields, which the host subscribes through the base fields `datenpunkt` and
 * `gesamtdauer`, declared once, hidden. No object of a data point is stored. Stored in user projects from the first
 * release on: every name and value here.
 *
 * Defaults stand in one place, the fields of an entry among them: the widget, its start size and its tests read
 * the data through {@link readPointsData} and an entry through {@link pointEntryOf}, both checked against the
 * definitions when the module loads (`widgets/families/datetime/shared/readData`, ADR-0114). The host's Lese-Naht knows no numbered
 * field, so {@link pointEntryOf} is that of an entry: a display value it does not know reads as its default, while
 * a Deutung it does not know stays, and leaves the entry unreadable (ADR-0131: never guessed).
 */
import { clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import type { EntryLabelled } from '@/widgets/families/datetime/shared/ListDetailHull';
import { familyListFields, type FamilyList } from '@/widgets/families/datetime/shared/listFields';
import { noteField, textField } from '@/widgets/families/datetime/shared/PanelNote';
import { missesPick, pickPointAsync, pointPickField } from './pointPick';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { I18N_PREFIX, translate } from '@/core/util/translate';
import { fieldRulesOf, isBinding, usableWidgetData } from '@/core/util/usableWidgetData';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { numberedListCountOf, type NumberedList } from '@/widgets/families/shared/numberedList';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';
import { PATTERN_TOKENS, patternPieces } from '@/widgets/families/shared/timeFormat';

import type { DateTimePointsFieldsRxData } from '@/types/field-definitions/date-time-points-fields';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { DataPickFields } from '@/core/fields/pickedWidgetData';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** Options of a select field: a value with its label key. */
const options = (key: string, values: readonly string[]): { value: string; label: string }[] =>
    values.map(value => ({ value, label: `${key}_${value}` }));

/**
 * Options of a select field of an entry: their label keys carry the set's prefix. The host's catalog prefixes the
 * labels of the fields a widget declares; an entry's fields reach its `Editor` through the detail hull as they are.
 */
const entryOptions = (key: string, values: readonly string[]): { value: string; label: string }[] =>
    options(`${I18N_PREFIX}${key}`, values);

/** The values of `reihenfolge`. */
const ORDERS = options('datetime_reihenfolge', ['fest', 'zeit']);

/** The Deutungen of an entry (ADR-0131). */
const DEUTUNGEN = entryOptions('datetime_deutung', ['zeitpunkt', 'restdauer', 'aenderung', 'aktualisierung', 'termin']);

/** The named forms of a moment; any other text is a pattern (ADR-0120). */
const FORMS = ['timestamp', 'iso', 'tag'];

/** The units of a Restdauer, written as they are. */
const UNITS = ['ms', 's', 'min', 'h', 'h:mm'];

/** The values of `aufloesung`. */
const RESOLUTIONS = entryOptions('datetime_aufloesung', ['auto', 'tage', 'sekunden']);

/** The values of `nachAblauf`. */
const AFTER_END = entryOptions('datetime_nach_ablauf', ['weiter', 'fertig', 'ausblenden']);

/** The values of `bedingung`. */
const CONDITIONS = entryOptions('datetime_bedingung', ['immer', 'wahr', 'unwahr']);

/** The units of a Warnschwelle. */
const THRESHOLD_UNITS = entryOptions('datetime_warnschwelle', ['min', 'h', 'd']);

/** What the panel knows of a stored value: a binding may be anything, else the value. */
const BOUND = Symbol('bound');

/**
 * A field of entry n as the panel reads it from the raw data: a binding as {@link BOUND}, an emptied value as unset.
 *
 * @param data - The raw data of a widget.
 * @param key - The numbered key.
 * @returns The value.
 */
const rawOf = (data: WidgetData, key: string): unknown => {
    const value: unknown = data[key];
    if (isBinding(value)) {
        return BOUND;
    }
    return value === '' || value === null ? undefined : value;
};

/**
 * The Deutung of entry n as the panel reads it from the raw data: unset counts as `zeitpunkt`.
 *
 * @param data - The raw data of a widget.
 * @param at - The numbered name of a field of entry n.
 * @returns The stored Deutung, {@link BOUND} or `zeitpunkt`.
 */
const deutungAt = (data: WidgetData, at: (name: string) => string): unknown =>
    rawOf(data, at('deutung')) ?? 'zeitpunkt';

/** The fields of a point in time a pattern carries: date, time, both or neither. */
const patternParts = (pattern: string): { date: boolean; time: boolean } => {
    const fields = patternPieces(pattern).flatMap(piece => ('token' in piece ? [PATTERN_TOKENS[piece.token]] : []));
    return {
        date: fields.some(field => field === 'year' || field === 'month' || field === 'day'),
        time: fields.some(field => field === 'hour' || field === 'minute' || field === 'second'),
    };
};

/** The fields of an entry whose visibility depends on others (the Einheit and the Gesamtdauer share one). */
type VisibilityRule =
    | 'ausKommentar'
    | 'form'
    | 'restdauer'
    | 'suchwort'
    | 'aufloesung'
    | 'nachAblauf'
    | 'bedingung'
    | 'warnschwelleEinheit';

/**
 * The visibility of the fields of entry n by the raw data of one widget (spec „Sichtbarkeit eines Eintragsfelds“):
 * an unset Deutung counts as `zeitpunkt`, a bound field keeps all that depends on it, since the panel does not
 * know its value. The detail hull hides a field only when its rule holds for every selected widget.
 *
 * @param at - The numbered name of a field of entry n.
 * @returns The `hidden` rule of each dependent field.
 */
const entryVisibility = (
    at: (name: string, suffix?: string) => string,
): Record<VisibilityRule, (data: WidgetData) => boolean> => {
    const deutungOf = (data: WidgetData): unknown => deutungAt(data, at);
    const may = (data: WidgetData, deutung: string): boolean => [BOUND, deutung].includes(deutungOf(data) as string);
    /** Whether the entry is known to read `val` in a pattern (not from the comment), and that pattern's parts. */
    const ownPattern = (data: WidgetData): { date: boolean; time: boolean } | undefined => {
        const form = rawOf(data, at('form'));
        const comment = rawOf(data, at('ausKommentar'));
        if (deutungOf(data) !== 'zeitpunkt' || (comment !== undefined && comment !== false)) {
            return undefined;
        }
        if (form === 'tag') {
            return { date: true, time: false };
        }
        return typeof form === 'string' && !FORMS.includes(form) ? patternParts(form) : undefined;
    };
    return {
        ausKommentar: (data: WidgetData): boolean => !may(data, 'zeitpunkt'),
        form: (data: WidgetData): boolean => !may(data, 'zeitpunkt') || rawOf(data, at('ausKommentar')) === true,
        restdauer: (data: WidgetData): boolean => !may(data, 'restdauer'),
        suchwort: (data: WidgetData): boolean => !may(data, 'termin'),
        // A calendar day counts days alone. Known gap: ISO text without a time shows only in its value.
        aufloesung: (data: WidgetData): boolean => {
            const parts = ownPattern(data);
            return !!parts && parts.date && !parts.time;
        },
        // A time of day has no end; a Termin of a list hides while none comes next.
        nachAblauf: (data: WidgetData): boolean => {
            const parts = ownPattern(data);
            const ends = ['zeitpunkt', 'restdauer', 'termin'].some(deutung => may(data, deutung));
            return !ends || (!!parts && parts.time && !parts.date);
        },
        bedingung: (data: WidgetData): boolean => !(may(data, 'aenderung') || may(data, 'aktualisierung')),
        warnschwelleEinheit: (data: WidgetData): boolean => rawOf(data, at('warnschwelle')) === undefined,
    };
};

/** The label of the Warnschwelle per Deutung: what is left ahead, or how long it has been. */
const THRESHOLD_LABELS: Readonly<Record<string, string>> = {
    zeitpunkt: 'datetime_warnschwelle_noch',
    restdauer: 'datetime_warnschwelle_noch',
    aenderung: 'datetime_warnschwelle_ab',
    aktualisierung: 'datetime_warnschwelle_ab',
    termin: 'datetime_warnschwelle_noch',
};

/**
 * The label of the Warnschwelle of the selected widgets: after their Deutung while it says the same for all, else
 * neutral — for Deutungen that disagree, a bound one and one this version does not know.
 *
 * @param deutungen - The Deutung of the entry per selected widget, as the panel reads it.
 * @returns The label's translation key.
 */
const thresholdLabel = (deutungen: readonly unknown[]): string => {
    const labels = new Set(
        deutungen.map(deutung => (typeof deutung === 'string' ? THRESHOLD_LABELS[deutung] : undefined)),
    );
    const [label] = labels;
    return labels.size === 1 && label ? label : 'datetime_warnschwelle';
};

/**
 * The fields of entry n, in the order of its detail: name and icon, the source, the display.
 *
 * @param n - The entry number (1-based); none for the unnumbered names the base fields and the defaults go by.
 * @returns Its fields.
 */
export const pointFieldsOf = (n?: number): (RxWidgetInfoAttributesField & { name: string })[] => {
    const at = (name: string, suffix = ''): string => `${name}${n ?? ''}${suffix}`;
    const hidden = entryVisibility(at);
    const deutungOfEntry = (data: WidgetData): unknown => deutungAt(data, at);
    return [
        { name: at('bezeichnung'), type: 'text', label: 'datetime_bezeichnung' },
        { name: at('symbol'), type: 'icon64', label: 'datetime_symbol' },
        { name: at('datenpunkt'), type: 'id', label: 'datetime_datenpunkt', onChange: pickPointAsync },
        { name: at('deutung'), type: 'select', label: 'datetime_deutung', options: DEUTUNGEN, default: 'zeitpunkt' },
        { name: at('ausKommentar'), type: 'checkbox', label: 'datetime_aus_kommentar', hidden: hidden.ausKommentar },
        {
            name: at('form'),
            type: 'auto',
            label: 'datetime_form',
            options: FORMS,
            noTranslation: true,
            hidden: hidden.form,
        },
        {
            name: at('einheit'),
            type: 'select',
            label: 'datetime_einheit',
            options: UNITS,
            noTranslation: true,
            hidden: hidden.restdauer,
        },
        { name: at('gesamtdauer'), type: 'id', label: 'datetime_gesamtdauer', hidden: hidden.restdauer },
        { name: at('suchwort'), type: 'text', label: 'datetime_suchwort', hidden: hidden.suchwort },
        {
            name: at('aufloesung'),
            type: 'select',
            label: 'datetime_aufloesung',
            options: RESOLUTIONS,
            default: 'auto',
            hidden: hidden.aufloesung,
        },
        {
            name: at('nachAblauf'),
            type: 'select',
            label: 'datetime_nach_ablauf',
            options: AFTER_END,
            default: 'weiter',
            hidden: hidden.nachAblauf,
        },
        {
            name: at('bedingung'),
            type: 'select',
            label: 'datetime_bedingung',
            options: CONDITIONS,
            default: 'immer',
            hidden: hidden.bedingung,
        },
        {
            name: at('warnschwelle'),
            type: 'number',
            label: 'datetime_warnschwelle',
            labelOf: (widgets: readonly WidgetData[]) => thresholdLabel(widgets.map(deutungOfEntry)),
        } as RxWidgetInfoAttributesField & EntryLabelled & { name: string },
        {
            name: at('warnschwelle', 'Einheit'),
            type: 'select',
            label: 'datetime_warnschwelle_einheit',
            options: THRESHOLD_UNITS,
            default: 'min',
            hidden: hidden.warnschwelleEinheit,
        },
    ];
};

/** The entries: counted by `eintragAnzahl`, at most 99 (the host's digit rule takes two digits). */
export const POINT_LIST: NumberedList = {
    counter: 'eintragAnzahl',
    max: 99,
    keysOf: n => pointFieldsOf(n).map(({ name }) => name),
};

/** The list of entries in the panel: the name above, the data point below — of a Termin with its Suchwort. */
const POINTS_LIST: FamilyList = {
    list: POINT_LIST,
    counter: { label: 'datetime_eintraege', default: 0 },
    rowText: (entry, data) => {
        const name = String(data[`bezeichnung${entry}`] ?? '');
        const id = String(data[`datenpunkt${entry}`] ?? '');
        const word = data[`deutung${entry}`] === 'termin' ? String(data[`suchwort${entry}`] ?? '').trim() : '';
        return {
            top: name.trim() ? name : translate('datetime_eintrag_n', String(entry)),
            below: id ? [id, word].filter(Boolean).join(' · ') : translate('datetime_kein_datenpunkt'),
            belowCut: id ? 'start' : 'end',
        };
    },
    fieldsOf: pointFieldsOf,
};

/**
 * The entries a widget holds, as its panel counts them: `eintragAnzahl` within 0…99, unset or no number is none.
 *
 * @param data - The widget data.
 * @returns The number of entries.
 */
export const pointsCountOf = (data: object): number => numberedListCountOf(POINTS_LIST.list, data);

/**
 * The data points the Lese-Naht reads the object of (ADR-0131): of the entries that miss what the pick of their data
 * point stores (`widgets/families/datetime/DateTimePointsCollectionWidget/pointPick`). Its pick fills only what the data leave unset, no name, and writes nothing.
 *
 * @param data - The widget data.
 * @returns The id fields of those entries.
 */
export const pointsPickFieldsOf: DataPickFields = data =>
    Array.from({ length: pointsCountOf(data) }, (_entry, index) => index + 1)
        .filter(n => missesPick(data, n))
        .map(pointPickField);

/**
 * A base field of a numbered id field: hidden, so the panel never shows it, and labelled for the assistant alone,
 * which must not take it for entry 1. Through it the host subscribes `<name>{n}` by its digit rule.
 *
 * @param name - The unnumbered name.
 * @returns The field.
 */
const baseIdField = (name: string): RxWidgetInfoAttributesField => ({
    name,
    type: 'id',
    label: 'datetime_basis_leer',
    hidden: () => true,
});

/**
 * The panel groups of the Zeitpunkte.
 *
 * @returns `common`, `entries`, `clock` and `display`.
 */
export function pointsFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_points_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'entries',
            label: 'datetime_group_entries',
            fields: [
                {
                    name: 'reihenfolge',
                    type: 'select',
                    label: 'datetime_reihenfolge',
                    options: ORDERS,
                    default: 'fest',
                    emptiedReadsUnset: true,
                } as ExtendedField,
                {
                    name: 'unterzeileZeigen',
                    type: 'checkbox',
                    label: 'datetime_unterzeile',
                    default: true,
                },
                ...familyListFields(POINTS_LIST, [
                    noteField('eintraege'),
                    // Below the empty list: examples of data points that fit.
                    textField(
                        'hinweis:quellen',
                        () => translate('datetime_quellenhinweis'),
                        data => pointsCountOf(data) > 0,
                    ),
                ]),
                baseIdField('datenpunkt'),
                baseIdField('gesamtdauer'),
                // At the end of the group: what the box leaves out.
                noteField('platzEintraege', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [
                // Only the Unterzeile writes a time of day.
                hoursField({ hidden: (data: WidgetData) => data.unterzeileZeigen === false }),
                ...zoneFields(),
                ...clockSourceFields(),
            ],
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            fields: [viewField(), contentInsetField()],
        },
    ];
}

/** The fields of the Zeitpunkte that have a default: it reads them as set. */
const PRESET = [
    'reihenfolge',
    'unterzeileZeigen',
    'eintragAnzahl',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Zeitpunkte widget as it reads them: what has a default is set. */
export type PointsData = ReadData<DateTimePointsFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Zeitpunkte widget as it reads them: at runtime after the Lese-Naht (the same data), for its start
 * size and in its tests.
 */
export const readPointsData = dataReading<DateTimePointsFieldsRxData, (typeof PRESET)[number]>(
    pointsFieldGroups(),
    PRESET,
);

/** The fields of an entry, by their unnumbered names. */
export interface PointEntryFields {
    bezeichnung?: string;
    symbol?: string;
    datenpunkt?: string;
    /** As stored: a Deutung this version does not know stays, and leaves the entry unreadable. */
    deutung?: string;
    ausKommentar?: boolean;
    form?: string;
    einheit?: string;
    gesamtdauer?: string;
    suchwort?: string;
    aufloesung?: 'auto' | 'tage' | 'sekunden';
    nachAblauf?: 'weiter' | 'fertig' | 'ausblenden';
    bedingung?: 'immer' | 'wahr' | 'unwahr';
    warnschwelle?: number | string;
    warnschwelleEinheit?: 'min' | 'h' | 'd';
}

/** The fields of an entry that have a default. */
const ENTRY_PRESET = ['deutung', 'aufloesung', 'nachAblauf', 'bedingung', 'warnschwelleEinheit'] as const;

/** An entry as the type reads it: what has a default is set. */
export type PointEntry = ReadData<PointEntryFields, (typeof ENTRY_PRESET)[number]>;

/** The fields of an entry as one group: their defaults and rules are read as a widget's are. */
const ENTRY_GROUPS: RxWidgetInfoGroup[] = [{ name: 'entry', fields: pointFieldsOf() }];

/** The fields that decide how a state is read: an unknown value is not their default, it leaves the entry unreadable. */
const READING_FIELDS: readonly string[] = ['deutung', 'form', 'einheit'];

/** The rules of the display fields: an unknown value reads as unset, so as the default. */
const DISPLAY_RULES = fieldRulesOf([
    { name: 'entry', fields: pointFieldsOf().filter(({ name }) => !READING_FIELDS.includes(name)) },
]);

/** The reading of an entry's fields, checked against their definitions when the module loads. */
const readEntryFields = dataReading<PointEntryFields, (typeof ENTRY_PRESET)[number]>(ENTRY_GROUPS, ENTRY_PRESET);

/** The unnumbered names of an entry's fields with their numbered suffix, if any. */
const ENTRY_KEYS = pointFieldsOf().map(({ name }) => name);

/**
 * Entry n as the type reads it: its own fields under their unnumbered names, a display value this version does not
 * know as its default, an emptied reading field as unset.
 *
 * @param data - The widget data.
 * @param n - The entry number (1-based).
 * @returns The entry.
 */
export function pointEntryOf(data: WidgetData, n: number): PointEntry {
    const numbered = pointFieldsOf(n);
    const own = Object.fromEntries(
        ENTRY_KEYS.map((key, index) => {
            const value: unknown = data[numbered[index].name];
            return [key, READING_FIELDS.includes(key) && value === '' ? undefined : value];
        }),
    );
    return readEntryFields(usableWidgetData(own, DISPLAY_RULES));
}
