/**
 * The fields of the Wecker and how it reads its data from them (ADR-0136, ADR-0142).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmFields
 * @remarks
 * Fields of one type, not of the family: no other module of the family imports it. The panel's groups follow the
 * rule of the family (ADR-0142 no. 1) — `common` with the KI-Leitfaden first and the hidden frame fields, the one own
 * group `alarm` with the Stellwerte and the options, the clock, last `display` — and carry a field with a default
 * each: the host folds a group without one and drops its fields. Stored in user projects from the first release on:
 * - `bezeichnung` — the name of the Wecker, its top line;
 * - the Stellwerte `tageszeit` (with `tageszeitForm`), `wochentage` (with `wochentageForm`) and `aktiv`, each a
 *   Hilfs-OID (`widgets/families/datetime/shared/stellwertFields`);
 * - `beimAendernEinschalten` — a change of Tageszeit or Wochentage switches Aktiv on (ADR-0136 no. 7);
 * - `minutenschritt` — the step of the minute: `1`, `5`, `10`, `15`, `30`; an unknown one reads as the default;
 * - `onlyDisplay` — the core's „Nur anzeigen“, with the family's lock.
 *
 * Of the family fields only those that act in it: the Stundenformat, the zone and the clock (no seconds, no date). The
 * widget, its start size and its tests read the data through {@link readAlarmData}: what is unset is the default of
 * its field (`widgets/families/datetime/shared/readData`, ADR-0114), so no reading site has a fallback of its own.
 */
import { DEFAULT_MINUTE_STEP, MINUTE_STEPS } from '@/widgets/families/datetime/shared/minuteStep';
import { clockSourceFields, hoursField, zoneFields } from '@/widgets/families/datetime/shared/clockFields';
import { noteField } from '@/widgets/families/datetime/shared/PanelNote';
import { dataReading, type ReadData } from '@/widgets/families/datetime/shared/readData';
import {
    holdsId,
    stellwertFields,
    stellwertOnlyDisplayField,
    type StellwertName,
} from '@/widgets/families/datetime/shared/stellwertFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import type { DateTimeAlarmFieldsRxData } from '@/types/field-definitions/date-time-alarm-fields';
import type { RxWidgetInfoGroup, WidgetData } from '@iobroker/types-vis-2';

/** The Stellwerte of the Wecker, in the order of its group. */
export const ALARM_STELLWERTE: readonly StellwertName[] = ['tageszeit', 'wochentage', 'aktiv'];

/**
 * The panel groups of the Wecker.
 *
 * @returns `common`, `alarm`, `clock` and `display`.
 */
export function alarmFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField('datetime_alarm_collection_widget_ai_guide'), ...familyCommonFields()],
        },
        {
            name: 'alarm',
            label: 'datetime_group_alarm',
            fields: [
                { name: 'bezeichnung', type: 'text', label: 'datetime_bezeichnung' },
                ...stellwertFields('tageszeit', 'tageszeit'),
                ...stellwertFields('wochentage', 'wochentage'),
                ...stellwertFields('aktiv'),
                {
                    name: 'beimAendernEinschalten',
                    type: 'checkbox',
                    label: 'datetime_beim_aendern_einschalten',
                    default: false,
                    hidden: (data: WidgetData) => !holdsId(data, 'aktiv'),
                },
                {
                    name: 'minutenschritt',
                    type: 'select',
                    label: 'datetime_minutenschritt',
                    options: MINUTE_STEPS.map(value => ({ value, label: value })),
                    noTranslation: true,
                    default: DEFAULT_MINUTE_STEP,
                },
                stellwertOnlyDisplayField(ALARM_STELLWERTE),
                noteField('platzWecker', 'info'),
            ],
        },
        {
            name: 'clock',
            label: 'datetime_group_time',
            fields: [hoursField(), ...zoneFields(), ...clockSourceFields()],
        },
        {
            name: 'display',
            label: 'datetime_group_display',
            // „Einfach“ only shows; the Wecker is set in the Mini-Dialog (spec „Attributpanel“, Hilfetexte).
            fields: [{ ...viewField(), tooltip: 'datetime_ansicht_tooltip' }, contentInsetField()],
        },
    ];
}

/** The fields of the Wecker that have a default: it reads them as set. */
const PRESET = [
    'beimAendernEinschalten',
    'minutenschritt',
    'onlyDisplay',
    'stundenformat',
    'zeitzone',
    'zeitquelle',
    'ansicht',
    'inhaltsabstand',
] as const;

/** The data of a Wecker as it reads them: what has a default is set. */
export type AlarmData = ReadData<DateTimeAlarmFieldsRxData, (typeof PRESET)[number]>;

/**
 * The data of a Wecker as it reads them: at runtime after the Lese-Naht (the same data), for its start size and in
 * its tests.
 */
export const readAlarmData = dataReading<DateTimeAlarmFieldsRxData, (typeof PRESET)[number]>(
    alarmFieldGroups(),
    PRESET,
);
