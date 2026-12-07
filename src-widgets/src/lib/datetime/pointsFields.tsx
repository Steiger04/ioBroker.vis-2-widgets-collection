/**
 * The fields of the Zeitpunkte, the fields of their entries, and how the type reads its data from them.
 *
 * @module lib/datetime/pointsFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own content (`entries`), then its one source, the clock, last `display` —
 * and carry a field with a default each: the host folds a group without one and drops its fields.
 *
 * The entries are a Nummernliste (ADR-0121): entry n stores its fields as `<name>{n}`, the number before every
 * suffix (`warnschwelle{n}Einheit`), counted by `eintragAnzahl`; the list field of the family edits them
 * (`lib/datetime/listFields`). Each entry reads one state by one of four Deutungen (ADR-0131); its data point and
 * its Gesamtdauer are numbered id fields, which the host subscribes through the base fields `datenpunkt` and
 * `gesamtdauer`, declared once, hidden. No object of a data point is stored. Stored in user projects from the first
 * release on: every name and value here.
 *
 * Defaults stand in one place, the fields of an entry among them: the widget, its start size and its tests read
 * the data through {@link readPointsData} and an entry through {@link pointEntryOf}, both checked against the
 * definitions when the module loads (`lib/datetime/readData`, ADR-0114). The host's Lese-Naht knows no numbered
 * field, so {@link pointEntryOf} is that of an entry: a display value it does not know reads as its default, while
 * a Deutung it does not know stays, and leaves the entry unreadable (ADR-0131: never guessed).
 */
import { clockSourceFields, hoursField, zoneFields } from './clockFields';
import { noteField } from './PanelNote';
import { familyListFields, type FamilyList } from './listFields';
import { dataReading, type ReadData } from './readData';
import { createAiGuideField } from '../fieldFactories';
import { translate } from '../translate';
import { fieldRulesOf, usableWidgetData } from '../usableWidgetData';
import { familyCommonFields } from '../widgetFamily/familyCommonFields';
import { numberedListCountOf } from '../widgetFamily/numberedList';
import { contentInsetField, viewField } from '../widgetFamily/stageFields';

import type { DateTimePointsFieldsRxData } from '../../types/field-definitions/date-time-points-fields';
import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** Options of a select field: a value with its label key. */
const options = (key: string, values: readonly string[]): { value: string; label: string }[] =>
    values.map(value => ({ value, label: `${key}_${value}` }));

/** The values of `reihenfolge`. */
const ORDERS = options('datetime_reihenfolge', ['fest', 'zeit']);

/** The Deutungen of an entry (ADR-0131). */
const DEUTUNGEN = options('datetime_deutung', ['zeitpunkt', 'restdauer', 'aenderung', 'aktualisierung']);

/** The named forms of a moment; any other text is a pattern (ADR-0120). */
const FORMS = ['timestamp', 'iso', 'tag'];

/** The units of a Restdauer, written as they are. */
const UNITS = ['s', 'min', 'h', 'h:mm'];

/** The values of `aufloesung`. */
const RESOLUTIONS = options('datetime_aufloesung', ['auto', 'tage', 'sekunden']);

/** The values of `nachAblauf`. */
const AFTER_END = options('datetime_nach_ablauf', ['weiter', 'fertig', 'ausblenden']);

/** The values of `bedingung`. */
const CONDITIONS = options('datetime_bedingung', ['immer', 'wahr', 'unwahr']);

/** The units of a Warnschwelle. */
const THRESHOLD_UNITS = options('datetime_warnschwelle', ['min', 'h', 'd']);

/**
 * The fields of entry n, in the order of its detail: name and icon, the source, the display.
 *
 * @param n - The entry number (1-based); none for the unnumbered names the base fields and the defaults go by.
 * @returns Its fields.
 */
export const pointFieldsOf = (n?: number): (RxWidgetInfoAttributesField & { name: string })[] => {
    const at = (name: string, suffix = ''): string => `${name}${n ?? ''}${suffix}`;
    return [
        { name: at('bezeichnung'), type: 'text', label: 'datetime_bezeichnung' },
        { name: at('symbol'), type: 'icon64', label: 'datetime_symbol' },
        { name: at('datenpunkt'), type: 'id', label: 'datetime_datenpunkt' },
        { name: at('deutung'), type: 'select', label: 'datetime_deutung', options: DEUTUNGEN, default: 'zeitpunkt' },
        { name: at('ausKommentar'), type: 'checkbox', label: 'datetime_aus_kommentar' },
        { name: at('form'), type: 'auto', label: 'datetime_form', options: FORMS, noTranslation: true },
        { name: at('einheit'), type: 'select', label: 'datetime_einheit', options: UNITS, noTranslation: true },
        { name: at('gesamtdauer'), type: 'id', label: 'datetime_gesamtdauer' },
        {
            name: at('aufloesung'),
            type: 'select',
            label: 'datetime_aufloesung',
            options: RESOLUTIONS,
            default: 'auto',
        },
        {
            name: at('nachAblauf'),
            type: 'select',
            label: 'datetime_nach_ablauf',
            options: AFTER_END,
            default: 'weiter',
        },
        { name: at('bedingung'), type: 'select', label: 'datetime_bedingung', options: CONDITIONS, default: 'immer' },
        { name: at('warnschwelle'), type: 'number', label: 'datetime_warnschwelle' },
        {
            name: at('warnschwelle', 'Einheit'),
            type: 'select',
            label: 'datetime_warnschwelle_einheit',
            options: THRESHOLD_UNITS,
            default: 'min',
        },
    ];
};

/** The list of entries: counted by `eintragAnzahl`, at most 99 (the host's digit rule takes two digits). */
const POINTS_LIST: FamilyList = {
    list: { counter: 'eintragAnzahl', max: 99, keysOf: n => pointFieldsOf(n).map(({ name }) => name) },
    counter: { label: 'datetime_eintraege', default: 0 },
    rowText: (entry, data) => {
        const name = String(data[`bezeichnung${entry}`] ?? '');
        const id = String(data[`datenpunkt${entry}`] ?? '');
        return {
            top: name.trim() ? name : translate('datetime_eintrag_n', String(entry)),
            below: id || translate('datetime_kein_datenpunkt'),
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
                ...familyListFields(POINTS_LIST, [noteField('eintraege')]),
                baseIdField('datenpunkt'),
                baseIdField('gesamtdauer'),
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
