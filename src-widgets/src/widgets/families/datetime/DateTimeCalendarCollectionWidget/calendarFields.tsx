/**
 * The fields of the Kalender and how it reads its data from them (ADR-0139, ADR-0142).
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarFields
 * @remarks
 * Fields of one type, not of the family (as `widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewFields`). Groups: `common`, then the own group
 * `month` with the bound date (a Stellwert) and the options of the sheet, the family's clock without seconds and
 * date, the Terminquelle with the Feiertage, and `display`. Each group carries a field with a default: the host folds
 * a group without one and drops its fields. Names are stored with every placed widget.
 *
 * The widget, its start size and its plan tests read the data through {@link readCalendarData}: what is unset is
 * the default of its field (`widgets/families/datetime/shared/readData`), so no reading site has a fallback of its own.
 */
import { appointmentFields } from '@/widgets/families/datetime/shared/appointmentFields';
import { clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import { holidayCalendarField } from '@/widgets/families/datetime/shared/HolidayCalendarField';
import { holidayFields } from '@/widgets/families/datetime/shared/holidayFields';
import { noteField, textField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import {
    holdsId,
    stellwertFields,
    stellwertOnlyDisplayField,
} from '@/widgets/families/datetime/shared/stellwertFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { DateTimeCalendarFieldsRxData } from '@/types/field-definitions/date-time-calendar-fields';
import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';
import type { ExtendedField } from '@/types/field-definitions/extended-field';

/** Whether a Terminquelle is chosen. */
const withoutList = (data: WidgetData): boolean => !data.termine;

/**
 * The fields of the group „Termine und Feiertage“, in the order of the spec: the note on the sources while no list is
 * chosen, the list with its note and the note on its Reichweite, the number of rows, the Feiertagskalender, the
 * Feiertag and the note on what the size leaves out.
 */
function eventFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    const [list, listNote, count] = appointmentFields();
    return [
        textField(
            'termine:quelle',
            () => translate('datetime_kalender_quellen'),
            data => !!data.termine,
        ),
        list,
        listNote,
        noteField('reichweite', 'info'),
        count,
        holidayCalendarField(),
        ...holidayFields({ adapterNote: false }),
        noteField('platzTermine', 'info'),
    ];
}

/**
 * The panel groups of the Kalender.
 *
 * @returns `common`, `month`, `clock`, `events` and `display`.
 */
export function calendarFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_calendar_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'month',
            label: 'datetime_group_month',
            fields: [
                ...stellwertFields('datum', 'kalendertag'),
                {
                    name: 'vergangenheitSperren',
                    type: 'checkbox',
                    label: 'datetime_vergangenheit_sperren',
                    default: false,
                    hidden: (data: WidgetData) => !holdsId(data, 'datum'),
                },
                stellwertOnlyDisplayField(['datum']),
                { name: 'kalenderwocheZeigen', type: 'checkbox', label: 'datetime_kalenderwoche', default: false },
                { name: 'mondtageZeigen', type: 'checkbox', label: 'datetime_mondtage', default: false },
                noteField('platzMonat', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [hoursField({ hidden: withoutList }), ...zoneFields(), ...clockSourceFields()],
        },
        {
            name: 'events',
            label: 'datetime_group_events_holidays',
            fields: eventFields(),
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            // „Einfach“ keeps the sheet operable, the rest is in the Mini-Dialog (spec „Größe und Anordnung“).
            fields: [{ ...viewField(), tooltip: 'datetime_ansicht_tooltip_kalender' }, contentInsetField()],
        },
    ];
}

/** The fields of the Kalender that have a default (the Vorgaben an einer Stelle): it reads them as set. */
const PRESET = [
    'vergangenheitSperren',
    'onlyDisplay',
    'kalenderwocheZeigen',
    'mondtageZeigen',
    'termineAnzahl',
    'feiertagskalender',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Kalender as it reads them: what has a default is set. */
export type CalendarData = ReadData<DateTimeCalendarFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Kalender as it reads them: at runtime after the Lese-Naht (the same data), for its start size and in
 * its plan tests.
 */
export const readCalendarData = dataReading<DateTimeCalendarFieldsRxData, (typeof PRESET)[number]>(
    calendarFieldGroups(),
    PRESET,
);
