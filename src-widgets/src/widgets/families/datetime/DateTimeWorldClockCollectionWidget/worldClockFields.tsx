/**
 * The fields of the Weltzeit and how it reads its data from them.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own content (`places`), then the clock, last `display` — and carry a
 * field with a default each: the host folds a group without one and drops its fields. Their names are stored with
 * every placed widget (`g_<name>`). Stored in user projects from the first release on:
 * - `tagesleisteZeigen` — a strip of day and night below each Ort;
 * - `unterzeileZeigen` — the time difference and the word of the day below each name;
 * - `nachtsAbdunkeln` — a quieter time where it is night;
 * - `ortAnzahl` — the Orte, a Nummernliste without an id field (ADR-0121): Ort n stores `bezeichnung{n}` and
 *   `zeitzone{n}`. A placed Weltzeit stores `ortAnzahl: 1` and nothing of its Ort: no city, no zone, no language —
 *   the own time with the name of the own city.
 *
 * The family fields are those of the clock that act in it (`widgets/families/datetime/shared/clockFields`): no seconds, no date.
 *
 * The widget, its start size and its tests read the data through {@link readWorldClockData}, an Ort through
 * {@link readPlace}: what is unset is the default of its field (`widgets/families/datetime/shared/readData`, ADR-0114), so no reading
 * site has a fallback of its own.
 */
import { blinkFields, clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import { familyListFields, type FamilyList } from '@/widgets/families/datetime/shared/listFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { cityOfZone } from './placeName';
import PlaceNameField from './PlaceNameField';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import { likeTheWidget, placeZoneField, widgetZoneOf } from '@/widgets/families/datetime/shared/zoneFields';
import { createAiGuideField, guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type {
    DateTimeWorldClockFieldsRxData,
    WorldClockPlace,
} from '@/types/field-definitions/date-time-world-clock-fields';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { NumberedList } from '@/widgets/families/shared/numberedList';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** The Orte: a Nummernliste without an id field, so without subscription, Lese-Naht or pick. */
export const PLACE_LIST: NumberedList = {
    counter: 'ortAnzahl',
    max: 99,
    keysOf: n => [`bezeichnung${n}`, `zeitzone${n}`],
};

/**
 * The zone an Ort's name and time go by, by the stored data of the selected widgets: its own, else the widget's.
 *
 * @param entry - The Ort's number.
 * @param selected - The stored data of the selected widgets.
 * @returns The zone as written; `undefined` while the widget's zone is bound or differs between them.
 */
const panelZoneOf = (entry: number, selected: readonly WidgetData[]): string | undefined =>
    String(selected[0]?.[`zeitzone${entry}`] ?? '') || widgetZoneOf(selected);

/**
 * The name an Ort goes by in the panel while its own is empty.
 *
 * @param entry - The Ort's number.
 * @param selected - The stored data of the selected widgets.
 * @returns The city of its zone; „Ort n“ where the panel does not know the zone.
 */
const panelPlaceNameOf = (entry: number, selected: readonly WidgetData[]): string => {
    const zone = panelZoneOf(entry, selected);
    return zone ? cityOfZone(zone) : translate('datetime_ort_nummer', String(entry));
};

/**
 * The field of an Ort's name, `bezeichnung{n}`: empty is the city of its zone, shown as the placeholder.
 *
 * @param entry - The Ort's number; none for the unnumbered name the detail is declared by.
 * @returns The field.
 */
const placeNameField = (entry?: number): RxWidgetInfoAttributesField | ExtendedField => {
    const name = `bezeichnung${entry ?? ''}`;
    return {
        name,
        type: 'custom',
        label: 'datetime_bezeichnung',
        storedValue: 'string',
        component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
            <PlaceNameField
                name={name}
                data={data}
                onDataChange={onDataChange}
                props={props}
                effective={selected => panelPlaceNameOf(entry ?? 1, selected)}
            />
        )),
    };
};

/**
 * The fields of Ort n, in the order of its detail: name, then zone.
 *
 * @param entry - The Ort's number; none for the unnumbered names.
 * @returns The fields.
 */
export const PLACE_FIELDS = (entry?: number): RxWidgetInfoAttributesField[] => [
    placeNameField(entry),
    placeZoneField(`zeitzone${entry ?? ''}`),
];

/** The list of the Orte in the panel: the name above, the zone below. */
const PLACES: FamilyList = {
    list: PLACE_LIST,
    counter: { label: 'datetime_orte', default: 1 },
    rowText: (entry, data, widgets) => {
        return {
            top: String(data[`bezeichnung${entry}`] ?? '') || panelPlaceNameOf(entry, widgets),
            below: String(data[`zeitzone${entry}`] ?? '') || likeTheWidget(widgets),
        };
    },
    fieldsOf: PLACE_FIELDS,
};

/** What the tooltips of the day and the night say: they follow the principal place of the zone. */
const DAY_AND_NIGHT = 'datetime_weltzeit_tag_nacht_tooltip';

/**
 * The panel groups of the Weltzeit.
 *
 * @returns `common`, `places`, `clock` and `display`.
 */
export function worldClockFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_world_clock_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'places',
            label: 'datetime_group_places',
            fields: [
                {
                    name: 'tagesleisteZeigen',
                    type: 'checkbox',
                    label: 'datetime_tagesleiste',
                    tooltip: DAY_AND_NIGHT,
                    default: true,
                },
                {
                    name: 'unterzeileZeigen',
                    type: 'checkbox',
                    label: 'datetime_unterzeile',
                    default: true,
                },
                {
                    name: 'nachtsAbdunkeln',
                    type: 'checkbox',
                    label: 'datetime_nachts_abdunkeln',
                    tooltip: DAY_AND_NIGHT,
                    default: true,
                },
                ...familyListFields(PLACES, [noteField('orte')]),
                // At the end of the group: what the box leaves out, and Orte without day and night.
                noteField('platzOrte', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [
                ...blinkFields(),
                hoursField(),
                ...zoneFields({ tooltip: 'datetime_weltzeit_zeitzone_tooltip' }),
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

/** The fields of the Weltzeit that have a default: it reads them as set. */
const PRESET = [
    'tagesleisteZeigen',
    'unterzeileZeigen',
    'nachtsAbdunkeln',
    'ortAnzahl',
    'doppelpunktBlinken',
    'blinktempo',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Weltzeit as it reads them: what has a default is set. */
export type WorldClockData = ReadData<DateTimeWorldClockFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Weltzeit as it reads them: at runtime after the Lese-Naht (the same data), for its start size
 * and in its tests.
 */
export const readWorldClockData = dataReading<DateTimeWorldClockFieldsRxData, (typeof PRESET)[number]>(
    worldClockFieldGroups(),
    PRESET,
);

/** The fields of an Ort that have a default. */
const PLACE_PRESET = ['zeitzone'] as const;

/** An Ort as the Weltzeit reads it: what has a default is set. */
export type PlaceData = ReadData<WorldClockPlace, (typeof PLACE_PRESET)[number]>;

/** An Ort's fields read by their own definitions: the defaults of an Ort stand in one place, too. */
const readPlaceData = dataReading<WorldClockPlace, (typeof PLACE_PRESET)[number]>(
    [{ name: 'place', fields: PLACE_FIELDS() }],
    PLACE_PRESET,
);

/**
 * Ort n of a Weltzeit as it reads it.
 *
 * @param data - The data of the widget.
 * @param entry - The Ort's number.
 * @returns Its name and its zone, unnumbered.
 */
export const readPlace = (data: WidgetData, entry: number): PlaceData =>
    readPlaceData({
        bezeichnung: data[`bezeichnung${entry}`] as string | undefined,
        zeitzone: data[`zeitzone${entry}`] as string | undefined,
    });
