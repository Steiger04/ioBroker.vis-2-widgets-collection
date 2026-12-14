/**
 * Wecker preview fixture.
 *
 * @module preview/scenes/datetime-alarm
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung as it is meant to be read: upright and full, the name with the Nächste-Zeile and its distance, the
 * switch beside them, the Tageszeit 06:30 on its wheels and the Wochentag keys in one row. It rings Monday to Saturday
 * and is on, so the next ring is tomorrow morning and the card is the sky at sunrise. The data points and their values
 * are made up; each Stellwert is stored with its object, as the pick in the editor stores it.
 */
import type { ReactElement } from 'react';

import DateTimeAlarmCollection from '@/widgets/families/datetime/DateTimeAlarmCollectionWidget/DateTimeAlarmCollection';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import DateTimeAlarmCollectionWidget from '@/widgets/families/datetime/DateTimeAlarmCollectionWidget/DateTimeAlarmCollectionWidget';
import { ALARM_START } from '@/widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmPlan';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const IDS = {
    time: 'demo.0.alarm.time',
    days: 'demo.0.alarm.weekdays',
    active: 'demo.0.alarm.active',
};

/** The object the pick stores beside an id: its type and whether it may be written. */
const writable = (id: string, type: string): Record<string, unknown> => ({ _id: id, type, write: true });

/** Every field the pick of a Stellwert fills is set, so the Lese-Naht reads no object. */
const DATA = {
    bezeichnung: 'Wake-up',
    tageszeit: IDS.time,
    tageszeitObject: writable(IDS.time, 'string'),
    tageszeitForm: 'HH:mm',
    wochentage: IDS.days,
    wochentageObject: writable(IDS.days, 'string'),
    aktiv: IDS.active,
    aktivObject: writable(IDS.active, 'boolean'),
    zeitzone: 'Europe/Berlin',
    basePadding: 1,
    baseElevation: 4,
};

/** A state as the host holds it: its value, when it was written and when it changed. */
const reported = (id: string, val: unknown): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ts`]: NOW - 3_600_000,
    [`${id}.lc`]: NOW - 3_600_000,
});

/** The widget's body as its class puts it together, with a week that begins on Monday. */
const Alarm = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={{}}
    >
        <DateTimeAlarmCollection weekStart={weekStartOf({ firstDayOfWeek: 'monday' }, 'en')} />
    </WidgetSources>
);

const datetimeAlarmScene: PreviewScene = {
    slug: 'datetime-alarm',
    component: Alarm,
    widgetClass: DateTimeAlarmCollectionWidget,
    size: {
        width: ALARM_START.size.width + 2 * PADDING,
        height: ALARM_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            // Written as the widget writes them: the time as HH:mm, the weekdays as a JSON text, 0 = Sunday.
            ...reported(IDS.time, '06:30'),
            ...reported(IDS.days, '[1,2,3,4,5,6]'),
            ...reported(IDS.active, true),
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimeAlarmScene;
