/**
 * The fields of the Tagesblick and how it reads its data from them.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it (as the field modules of a
 * heating type sit in `widgets/families/heating/shared/`). The panel's groups carry a field with a default each: the host folds a group without one and drops its fields.
 * Their names are stored with every placed widget (`g_<name>`).
 *
 * The widget, its start size and its plan tests read the data through {@link readDayViewData}: what is unset is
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
import { dateFields, weekAndMoonFields } from '@/widgets/families/datetime/shared/dateFields';
import { holidayCalendarField } from '@/widgets/families/datetime/shared/HolidayCalendarField';
import { holidayFields } from '@/widgets/families/datetime/shared/holidayFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import { dayViewSunFields } from './dayViewSunFields';

import type { DateTimeDayViewFieldsRxData } from '@/types/field-definitions/date-time-day-view-fields';
import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/**
 * The panel groups of the Tagesblick.
 *
 * @returns `common`, `clock`, `sun`, `events` and `display`.
 */
export function dayViewFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_day_view_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'clock',
            label: 'datetime_group_clock',
            fields: [
                secondsField(),
                ...blinkFields(),
                hoursField(),
                ...dateFields(),
                ...weekAndMoonFields(),
                ...zoneFields(),
                ...clockSourceFields(),
                noteField('platzUhr', 'info'),
            ],
        },
        {
            name: 'sun',
            label: 'datetime_group_sun',
            fields: [...dayViewSunFields(), noteField('platzSonne', 'info')],
        },
        {
            name: 'events',
            label: 'datetime_group_events',
            fields: [
                ...appointmentFields(),
                holidayCalendarField(),
                ...holidayFields(),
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

/** The fields of the Tagesblick that have a default: it reads them as set. */
const PRESET = [
    'sekundenZeigen',
    'doppelpunktBlinken',
    'blinktempo',
    'stundenformat',
    'datumZeigen',
    'datumsformat',
    'datumsmuster',
    'kalenderwocheZeigen',
    'mondZeigen',
    'zeitzone',
    'zeitquelle',
    'sonnendarstellung',
    'termineAnzahl',
    'feiertagskalender',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Tagesblick as it reads them: what has a default is set. */
export type DayViewData = ReadData<DateTimeDayViewFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Tagesblick as it reads them: at runtime after the Lese-Naht (the same data), for its start size
 * and in its plan tests.
 */
export const readDayViewData = dataReading<DateTimeDayViewFieldsRxData, (typeof PRESET)[number]>(
    dayViewFieldGroups(),
    PRESET,
);
