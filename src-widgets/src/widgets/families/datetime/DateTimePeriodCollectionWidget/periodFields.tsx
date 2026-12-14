/**
 * The fields of the Zeitraum, and how the type reads its data from them.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own group (`range`), the clock, last `display` — and carry a field
 * with a default each: the host folds a group without one and drops its fields (ADR-0142 Nr. 1).
 *
 * The own group holds the name, the Art, each Stellwert with its form and its note (`widgets/families/datetime/shared/stellwertFields`),
 * the operating options, „Nur anzeigen“ and the Platzhinweis. Von and Bis are the same two fields for every Art;
 * their form's kind is the Art's, so a change of the Art prefills both forms anew from the stored objects and drops
 * a form without one (ADR-0142 Nr. 6). Visibility reads the raw data: a bound `art` — or one this version does not
 * know — leaves everything visible; hiding deletes nothing. Stored in user projects from the first release on:
 * every name and value here.
 *
 * Defaults stand in one place: the widget, its start size and its tests read the data through
 * {@link readPeriodData}, checked against the definitions when the module loads (`widgets/families/datetime/shared/readData`). An
 * unknown value of an operating option reads as its default; the Art and the forms decide how a Stellwert is read
 * and written, so an unknown one stays and leaves it unreadable (spec „Unbekannte gespeicherte Werte“).
 */
import { clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import {
    holdsId,
    stellwertFields,
    stellwertOnlyDisplayField,
    stellwertPickField,
} from '@/widgets/families/datetime/shared/stellwertFields';
import { prefilledForm, type FormKind } from '@/widgets/families/datetime/shared/stellwertForms';
import { DEFAULT_MINUTE_STEP, MINUTE_STEPS } from '@/widgets/families/datetime/shared/minuteStep';
import { commitOidChange } from '@/core/fields/commonObjectFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { fieldRulesOf, isBinding, usableWidgetData } from '@/core/util/usableWidgetData';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { DateTimePeriodFieldsRxData } from '@/types/field-definitions/date-time-period-fields';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { DataPickFields, OidPickField } from '@/core/fields/pickedWidgetData';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** The Arten of a Zeitraum and the kind of form each reads and writes (ADR-0137 Nr. 2). */
export const ART_KINDS = {
    kalendertage: 'kalendertag',
    tageszeiten: 'tageszeit',
    zeitpunkte: 'zeitpunkt',
} as const satisfies Readonly<Record<string, FormKind>>;

/** The Art a Zeitraum has without a stored one. */
const DEFAULT_ART = 'kalendertage';

/**
 * The Art as the panel reads it from the raw data: unset or emptied as the default, a binding or a value this
 * version does not know as none — then everything stays visible.
 *
 * @param data - The raw data of a widget.
 * @returns The Art, or none.
 */
const rawArt = (data: WidgetData): keyof typeof ART_KINDS | undefined => {
    const art: unknown = data.art;
    if (art === undefined || art === null || art === '') {
        return DEFAULT_ART;
    }
    return !isBinding(art) && typeof art === 'string' && art in ART_KINDS ? (art as keyof typeof ART_KINDS) : undefined;
};

/** Whether the raw data are known to hold an Art other than `art`: a field of only that Art then hides. */
const isOtherArt = (data: WidgetData, art: keyof typeof ART_KINDS): boolean => {
    const known = rawArt(data);
    return known !== undefined && known !== art;
};

/** Whether the raw data are known to hold `art`: a field of all other Arten then hides. */
const isArtOf = (data: WidgetData, art: keyof typeof ART_KINDS): boolean => rawArt(data) === art;

/**
 * The kind of the forms of Von and Bis for the data: the Art's; none for an Art this version does not know.
 *
 * @param data - The widget data.
 * @returns The kind.
 */
export const periodFormKind = (data: WidgetData): FormKind | undefined => {
    const art = rawArt(data);
    return art === undefined ? undefined : ART_KINDS[art];
};

/**
 * The Art as the widget reads it: as the project stores it, since the Lese-Naht's Rückfall-Regel would read one this
 * version does not know as the default, and that one decides how Von and Bis are read and written (spec „Unbekannte
 * gespeicherte Werte“). A binding, an unset or an emptied one reads as the Lese-Naht hands it.
 *
 * @param stored - `art` as the project stores it.
 * @param read - `art` after the Lese-Naht.
 * @returns The Art to read Von and Bis by: perhaps one this version does not know.
 */
export const artAsStored = (stored: unknown, read: unknown): unknown =>
    stored === undefined || stored === null || stored === '' || isBinding(stored) ? read : stored;

/** The forms of Von and Bis. */
const ENDS = ['von', 'bis'] as const;

/**
 * The `onChange` of the Art: prefills `vonForm` and `bisForm` anew from the stored objects, as the pick does
 * (`prefilledForm`), and drops a form without one (ADR-0142 Nr. 6). A bound Art or one this version does not know
 * leaves them.
 *
 * @param _field - The field.
 * @param data - The widget data with the new Art.
 * @param changeData - vis-2's `changeData`.
 */
const changeArt = async (
    _field: RxWidgetInfoAttributesField,
    data: WidgetData,
    changeData: (newData: WidgetData) => void,
): Promise<void> => {
    await Promise.resolve();
    const kind = periodFormKind(data);
    if (kind === undefined) {
        return;
    }
    for (const end of ENDS) {
        const object = data[`${end}Object`] as { type?: unknown } | undefined;
        if (object && holdsId(data, end)) {
            data[`${end}Form`] = prefilledForm(kind, { id: data[end], type: object.type });
        } else {
            delete data[`${end}Form`];
        }
    }
    commitOidChange(data, changeData);
};

/** When a field hides by the raw data. */
type HiddenRule = (data: WidgetData) => boolean;

/**
 * The fields of a Stellwert, the id field and its form hidden by a rule; the form also by its own.
 *
 * @param fields - The fields of the Stellwert.
 * @param hidden - When its id field hides.
 * @returns The fields.
 */
const hiddenBy = (fields: RxWidgetInfoAttributesField[], hidden: HiddenRule): RxWidgetInfoAttributesField[] =>
    fields.map((field, index) => {
        if (index === 0) {
            return { ...field, hidden };
        }
        const own = field.hidden as HiddenRule | undefined;
        return field.name?.endsWith('Form')
            ? { ...field, hidden: (data: WidgetData) => hidden(data) || !!own?.(data) }
            : field;
    });

/**
 * The panel groups of the Zeitraum.
 *
 * @returns `common`, `range`, `clock` and `display`.
 */
export function periodFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_period_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'range',
            label: 'datetime_group_range',
            fields: [
                { name: 'bezeichnung', type: 'text', label: 'datetime_bezeichnung' },
                {
                    name: 'art',
                    type: 'select',
                    label: 'datetime_zeitraum_art',
                    options: Object.keys(ART_KINDS).map(value => ({ value, label: `datetime_zeitraum_art_${value}` })),
                    default: DEFAULT_ART,
                    emptiedReadsUnset: true,
                    onChange: changeArt,
                } as ExtendedField,
                ...stellwertFields('von', periodFormKind),
                ...stellwertFields('bis', periodFormKind),
                ...hiddenBy(stellwertFields('wochentage', 'wochentage'), data => isOtherArt(data, 'tageszeiten')),
                ...stellwertFields('aktiv'),
                {
                    name: 'minutenschritt',
                    type: 'select',
                    label: 'datetime_minutenschritt',
                    options: MINUTE_STEPS.map(value => ({ value, label: value })),
                    noTranslation: true,
                    default: DEFAULT_MINUTE_STEP,
                    emptiedReadsUnset: true,
                    hidden: (data: WidgetData) => isArtOf(data, 'kalendertage'),
                } as ExtendedField,
                { name: 'dauerPillenZeigen', type: 'checkbox', label: 'datetime_dauer_pillen_zeigen', default: true },
                {
                    name: 'vergangenheitSperren',
                    type: 'checkbox',
                    label: 'datetime_vergangenheit_sperren',
                    default: false,
                    hidden: (data: WidgetData) => isArtOf(data, 'tageszeiten'),
                },
                {
                    name: 'beimAendernEinschalten',
                    type: 'checkbox',
                    label: 'datetime_beim_aendern_einschalten',
                    default: false,
                    hidden: (data: WidgetData) => !holdsId(data, 'aktiv'),
                },
                stellwertOnlyDisplayField(['von', 'bis', 'wochentage', 'aktiv']),
                // At the end of the group: what the box leaves out, and what cannot be written.
                noteField('platzZeitraum', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [
                // A Kalendertag has no time of day.
                hoursField({ hidden: (data: WidgetData) => isArtOf(data, 'kalendertage') }),
                ...zoneFields(),
                ...clockSourceFields(),
            ],
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            // „Einfach“ only shows; the Zeitraum is set in the Mini-Dialog (spec „Attributpanel“, Hilfetexte).
            fields: [{ ...viewField(), tooltip: 'datetime_ansicht_tooltip' }, contentInsetField()],
        },
    ];
}

/** The fields of the Zeitraum that have a default: it reads them as set. */
const PRESET = [
    'art',
    'minutenschritt',
    'dauerPillenZeigen',
    'vergangenheitSperren',
    'beimAendernEinschalten',
    'onlyDisplay',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Zeitraum widget as it reads them: what has a default is set. */
export type PeriodData = ReadData<DateTimePeriodFieldsRxData & { onlyDisplay?: boolean }, (typeof PRESET)[number]>;

/** The reading of the fields, checked against their definitions when the module loads. */
const readFields = dataReading<DateTimePeriodFieldsRxData & { onlyDisplay?: boolean }, (typeof PRESET)[number]>(
    periodFieldGroups(),
    PRESET,
);

/** The operating options: an unknown value reads as unset, so as the default. */
const OPTION_RULES = fieldRulesOf([
    {
        name: 'options',
        fields: (periodFieldGroups().find(({ name }) => name === 'range')?.fields ?? []).filter(field =>
            ['minutenschritt', 'dauerPillenZeigen', 'vergangenheitSperren', 'beimAendernEinschalten'].includes(
                field.name ?? '',
            ),
        ),
    },
]);

/**
 * The data of a Zeitraum widget as it reads them: at runtime after the Lese-Naht (the same data), for its start size
 * and in its tests.
 *
 * @param data - The widget data.
 * @returns The data, an unknown operating option as its default.
 */
export const readPeriodData = (data: DateTimePeriodFieldsRxData | WidgetData): PeriodData =>
    readFields(usableWidgetData(data as DateTimePeriodFieldsRxData, OPTION_RULES));

/**
 * The data points the Lese-Naht reads the object of: Von and Bis with the form of their Art (ADR-0142 Nr. 5) — the
 * kind decided by the data, so not by the declared id fields —, Wochentage and Aktiv by their own fields.
 *
 * @param data - The widget data.
 * @returns The id fields of Von and Bis, for an Art this version knows.
 */
export const periodPickFieldsOf: DataPickFields = data => {
    const kind = periodFormKind(data);
    return kind === undefined ? [] : ENDS.map((end): OidPickField => stellwertPickField(end, kind));
};
