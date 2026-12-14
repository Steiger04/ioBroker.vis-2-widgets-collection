/**
 * The fields of the Tagesring and how it reads its data from them.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own content (`dial`), then the sources clock → sun → appointments, last
 * `display` — and carry a field with a default each: the host folds a group without one and drops its fields.
 * Their names are stored with every placed widget (`g_<name>`). Stored in user projects from the first release on:
 * - `darstellung` — the 24-hour ring, the clock face (ADR-0127) or the Lichtphasen (ADR-0145); no box changes it;
 * - `ziffern` — the numerals of the clock face;
 * - `sonnenzeitenZeigen` — sunrise and sunset in the centre of the ring;
 * - `legendeZeigen` — the appointments of the ring as a list beside it.
 *
 * The family fields are those that act in it (`widgets/families/datetime/shared/clockFields`, `dateFields`, `locationFields`,
 * `appointmentFields`). The groups `sun` and `events` act on the ring alone: with the clock face they are hidden.
 * The Lichtphasen read the Standort but neither sunrise and sunset, nor a Terminquelle, nor the date: with them
 * `events`, `sonnenzeitenZeigen` and the fields of the date are hidden. A bound `darstellung` keeps everything visible, since the panel does not know its
 * value.
 *
 * The widget, its start size and its plan tests read the data through {@link readDayRingData}: what is unset is
 * the default of its field (`widgets/families/datetime/shared/readData`, ADR-0114), so no reading site has a fallback of its own.
 */
import { appointmentFields } from '@/widgets/families/datetime/shared/appointmentFields';
import {
    blinkFields,
    clockSourceFields,
    hoursField,
    secondsField,
    zoneFields,
} from '@/widgets/families/datetime/shared/clockFields';
import { dateFields } from '@/widgets/families/datetime/shared/dateFields';
import { locationFields } from '@/widgets/families/datetime/shared/locationFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import type { LocationNaming } from '@/widgets/families/datetime/shared/WidgetLocation';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { isBinding } from '@/core/util/usableWidgetData';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { DateTimeDayRingFieldsRxData } from '@/types/field-definitions/date-time-day-ring-fields';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** The values of `darstellung` with their label keys. */
const VIEWS = [
    { value: 'ring', label: 'datetime_darstellung_ring' },
    { value: 'zifferblatt', label: 'datetime_darstellung_zifferblatt' },
    { value: 'lichtphasen', label: 'datetime_darstellung_lichtphasen' },
];

/** The values of `ziffern` with their label keys. */
const NUMERALS = [
    { value: 'keine', label: 'datetime_ziffern_keine' },
    { value: 'vier', label: 'datetime_ziffern_vier' },
    { value: 'alle', label: 'datetime_ziffern_alle' },
];

/**
 * Whether the panel knows the widget shows the clock face, by its raw data: a bound `darstellung` may be either,
 * an unset or unknown one reads as the ring.
 *
 * @param data - The raw data of the widget.
 * @returns Whether it does.
 */
const showsDial = (data: WidgetData): boolean => data.darstellung === 'zifferblatt';

/**
 * Whether the panel knows the widget shows the Lichtphasen, by its raw data.
 *
 * @param data - The raw data of the widget.
 * @returns Whether it does.
 */
const showsLightPhases = (data: WidgetData): boolean => data.darstellung === 'lichtphasen';

/**
 * Whether the panel knows the widget shows the ring, by its raw data.
 *
 * @param data - The raw data of the widget.
 * @returns Whether it does.
 */
const showsRing = (data: WidgetData): boolean => !showsDial(data) && !isBinding(data.darstellung);

/**
 * Whether the panel knows the widget reads no Terminquelle: the clock face and the Lichtphasen.
 *
 * @param data - The raw data of the widget.
 * @returns Whether it does not.
 */
const showsNoAppointments = (data: WidgetData): boolean => showsDial(data) || showsLightPhases(data);

/**
 * The fields of the date, also hidden with the Lichtphasen: their Ringmitte holds only the time and the phase.
 *
 * @returns The fields of the family's date.
 */
const ringDateFields = (): ReturnType<typeof dateFields> =>
    dateFields().map(field => {
        const own = field.hidden as ((data: WidgetData) => boolean) | undefined;
        return { ...field, hidden: (data: WidgetData) => showsLightPhases(data) || !!own?.(data) };
    });

/**
 * How the Tagesring names its Standort (`widgets/families/datetime/shared/WidgetSources`): the ring shows day and night by it, with or
 * without sunrise and sunset; the clock face shows no sun. An unknown `darstellung` reads as the ring.
 */
export const DAY_RING_LOCATION: LocationNaming = {
    showsSun: data => !('darstellung' in data) || data.darstellung !== 'zifferblatt',
};

/**
 * The fields of the group „Ring oder Zifferblatt“.
 *
 * @returns `darstellung` (`ring`) and, with the clock face, `ziffern` (`vier`).
 */
const dialFields = (): (RxWidgetInfoAttributesField | ExtendedField)[] => [
    {
        name: 'darstellung',
        type: 'select',
        label: 'datetime_darstellung',
        options: VIEWS,
        default: 'ring',
        emptiedReadsUnset: true,
    },
    {
        name: 'ziffern',
        type: 'select',
        label: 'datetime_ziffern',
        options: NUMERALS,
        default: 'vier',
        emptiedReadsUnset: true,
        hidden: showsRing,
    },
];

/**
 * The panel groups of the Tagesring.
 *
 * @returns `common`, `dial`, `clock`, `sun`, `events` and `display`.
 */
export function dayRingFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_day_ring_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'dial',
            label: 'datetime_group_dial',
            fields: dialFields(),
        },
        {
            name: 'clock',
            label: 'datetime_group_clock',
            fields: [
                secondsField(),
                // The clock face has no digits; the Lichtphasen show the time as the ring does.
                ...blinkFields({ hidden: showsDial }),
                hoursField(),
                ...ringDateFields(),
                ...zoneFields(),
                ...clockSourceFields(),
                noteField('platzUhr', 'info'),
            ],
        },
        {
            name: 'sun',
            label: 'datetime_group_sun',
            hidden: showsDial,
            fields: [
                {
                    name: 'sonnenzeitenZeigen',
                    type: 'checkbox',
                    label: 'datetime_sonnenzeiten',
                    default: true,
                    // The Lichtphasen name the current phase in their place.
                    hidden: showsLightPhases,
                },
                // The Standort stays visible without sunrise and sunset: the ring's day and night follow it.
                ...locationFields(() => false),
                noteField('platzSonne', 'info'),
            ],
        },
        {
            name: 'events',
            label: 'datetime_group_ring_events',
            hidden: showsNoAppointments,
            fields: [
                ...appointmentFields(),
                {
                    name: 'legendeZeigen',
                    type: 'checkbox',
                    label: 'datetime_legende',
                    default: true,
                    hidden: (data: WidgetData) => !data.termine,
                },
                noteField('platzTermine', 'info'),
            ],
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            fields: [viewField(), contentInsetField()],
        },
    ];
}

/** The fields of the Tagesring that have a default: it reads them as set. */
const PRESET = [
    'darstellung',
    'ziffern',
    'sekundenZeigen',
    'doppelpunktBlinken',
    'blinktempo',
    'stundenformat',
    'datumZeigen',
    'datumsformat',
    'datumsmuster',
    'zeitzone',
    'zeitquelle',
    'sonnenzeitenZeigen',
    'termineAnzahl',
    'legendeZeigen',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Tagesring as it reads them: what has a default is set. */
export type DayRingData = ReadData<DateTimeDayRingFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Tagesring as it reads them: at runtime after the Lese-Naht (the same data), for its start size
 * and in its plan tests.
 */
export const readDayRingData = dataReading<DateTimeDayRingFieldsRxData, (typeof PRESET)[number]>(
    dayRingFieldGroups(),
    PRESET,
);
