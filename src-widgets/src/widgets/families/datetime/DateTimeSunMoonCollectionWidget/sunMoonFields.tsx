/**
 * The fields of Sonne & Mond and how it reads its data from them.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family — `common`, the type's own content (`sunMoon`), then the sources clock → place, last `display` —
 * and carry a field with a default each: the host folds a group without one and drops its fields. Their names are
 * stored with every placed widget (`g_<name>`). Stored in user projects from the first release on:
 * - `darstellung` — the moon, its cycle or the sun compass (ADR-0145 no. 1); no box changes it;
 * - `hausDrehung` — the direction the front of the Kompass's house faces, clockwise from north; shown with the
 *   Kompass alone (a bound `darstellung` keeps it visible, since the panel does not know its value).
 *
 * It shows no time of day: of the group „Uhr und Datum“ it has what its lines write by — the Stundenformat, the
 * Datumsformat with its pattern (the date is always there), the zone and the clock (`widgets/families/datetime/shared/clockFields`,
 * `dateFields`). The Standort (`locationFields`) acts in every Darstellung: moonrise and moonset, the side the moon
 * is seen from, the sun of the compass.
 *
 * The widget, its start size and its plan tests read the data through {@link readSunMoonData}: what is unset is the
 * default of its field (`widgets/families/datetime/shared/readData`, ADR-0114), so no reading site has a fallback of its own.
 */
import { clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import { dateFields } from '@/widgets/families/datetime/shared/dateFields';
import { locationFields } from '@/widgets/families/datetime/shared/locationFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import type { LocationNaming } from '@/widgets/families/datetime/shared/WidgetLocation';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { isBinding } from '@/core/util/usableWidgetData';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { DateTimeSunMoonFieldsRxData } from '@/types/field-definitions/date-time-sun-moon-fields';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** The Darstellungen of Sonne & Mond. */
export type SunMoonView = NonNullable<DateTimeSunMoonFieldsRxData['darstellung']>;

/** The values of `darstellung` with their label keys, the start first. */
const VIEWS: readonly { readonly value: SunMoonView; readonly label: string }[] = [
    { value: 'mond', label: 'datetime_darstellung_mond' },
    { value: 'mondzyklus', label: 'datetime_darstellung_mondzyklus' },
    { value: 'kompass', label: 'datetime_darstellung_kompass' },
];

/** The Darstellung at the start. */
const START_VIEW = VIEWS[0].value;

/**
 * The Darstellung a stored `darstellung` names; an unknown one reads as the one at the start.
 *
 * @param value - The stored value.
 * @returns The Darstellung.
 */
export const sunMoonViewOf = (value: unknown): SunMoonView =>
    VIEWS.find(view => view.value === value)?.value ?? START_VIEW;

/** The Hausdrehung: whole degrees clockwise from north, the front to the south at the start. */
export const HOUSE_TURN = { min: 0, max: 359, step: 1, standard: 180 } as const;

/**
 * The Hausdrehung as the Kompass reads it: the Rückfall-Regel lets a text that reads as a number through (ADR-0114,
 * the vis-2 text input and the assistant may store one), so it is read as that number here. `Number` is the reading
 * the family's number rule (`core/util/optionalNumber`, ADR-0109 no. 7) names for the runtime reader of a field with
 * `emptiedReadsUnset` and a default: the reading layer hands it only that rule's numbers, else the default, so a
 * fallback here would be a second copy of the default.
 *
 * @param hausDrehung - The field's value, its default where it is unset.
 * @returns The degrees.
 */
export const houseTurnOf = (hausDrehung: unknown): number => Number(hausDrehung);

/**
 * Whether the panel may show what acts on the Kompass alone, by the raw data: with the Kompass, or with a bound
 * `darstellung` it cannot tell.
 *
 * @param data - The raw data of the widget.
 * @returns Whether it does.
 */
const mayShowCompass = (data: WidgetData): boolean => data.darstellung === 'kompass' || isBinding(data.darstellung);

/**
 * How Sonne & Mond names its Standort (`widgets/families/datetime/shared/WidgetSources`): every Darstellung reads it, so a missing one is
 * always told.
 */
export const SUN_MOON_LOCATION: LocationNaming = {
    showsSun: () => true,
};

/**
 * The panel groups of Sonne & Mond.
 *
 * @returns `common`, `sunMoon`, `clock`, `place` and `display`.
 */
export function sunMoonFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_sun_moon_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'sunMoon',
            label: 'datetime_group_sonne_und_mond',
            fields: [
                {
                    name: 'darstellung',
                    type: 'select',
                    label: 'datetime_darstellung',
                    options: [...VIEWS],
                    default: START_VIEW,
                    emptiedReadsUnset: true,
                } as ExtendedField,
                {
                    name: 'hausDrehung',
                    type: 'slider',
                    label: 'datetime_hausdrehung',
                    min: HOUSE_TURN.min,
                    max: HOUSE_TURN.max,
                    step: HOUSE_TURN.step,
                    default: HOUSE_TURN.standard,
                    emptiedReadsUnset: true,
                    hidden: (data: WidgetData) => !mayShowCompass(data),
                } as ExtendedField,
                noteField('platzSonneMond', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [
                hoursField(),
                // The date is always there: the lines name days.
                ...dateFields().filter(field => field.name !== 'datumZeigen'),
                ...zoneFields(),
                ...clockSourceFields(),
            ],
        },
        {
            name: 'place',
            label: 'datetime_group_standort',
            fields: locationFields(() => false),
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            fields: [viewField(), contentInsetField()],
        },
    ];
}

/** The fields of Sonne & Mond that have a default: it reads them as set. */
const PRESET = [
    'darstellung',
    'hausDrehung',
    'stundenformat',
    'datumsformat',
    'datumsmuster',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Sonne & Mond as it reads them: what has a default is set. */
export type SunMoonData = ReadData<DateTimeSunMoonFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Sonne & Mond as it reads them: at runtime after the Lese-Naht (the same data), for its start size and
 * in its plan tests.
 */
export const readSunMoonData = dataReading<DateTimeSunMoonFieldsRxData, (typeof PRESET)[number]>(
    sunMoonFieldGroups(),
    PRESET,
);
