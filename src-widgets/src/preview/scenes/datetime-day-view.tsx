/**
 * Uhr und Tagesblick preview fixture.
 *
 * @module preview/scenes/datetime-day-view
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image
 * shows the Start-Anordnung as it is meant to be read: the time, the date with the calendar week and the
 * moon, the Tageskurve with its times, three appointments and the next holiday. They are made up, and the
 * list has no more than what a script must write (`lib/datetime/appointments`).
 */
import type { ReactElement } from 'react';

import DateTimeDayViewCollection from '../../DateTimeDayViewCollectionWidget/DateTimeDayViewCollection';
import DateTimeDayViewCollectionWidget from '../../DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget';
import { DAY_VIEW_START } from '../../DateTimeDayViewCollectionWidget/dayViewPlan';
import WidgetAppointments from '../../lib/datetime/WidgetAppointments';
import WidgetLocation from '../../lib/datetime/WidgetLocation';
import WidgetTime from '../../lib/datetime/WidgetTime';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const IDS = {
    termine: 'demo.0.calendar.table',
    feiertagName: 'demo.0.holidays.next.name',
    feiertagDatum: 'demo.0.holidays.next.date',
    feiertagHeute: 'demo.0.holidays.today.name',
};

const APPOINTMENTS = [
    { event: 'Dentist', _date: '2026-09-04T14:30:00+02:00', _end: '2026-09-04T15:30:00+02:00' },
    { event: 'Dinner with Anna', _date: '2026-09-05T19:00:00+02:00', _end: '2026-09-05T22:00:00+02:00' },
    { event: 'Piano lesson', _date: '2026-09-08T16:15:00+02:00', _end: '2026-09-08T17:00:00+02:00' },
];

const DATA = { ...IDS, zeitzone: 'Europe/Berlin', basePadding: 1, baseElevation: 4 };

/** The widget's body as its class puts it together, with Berlin as the location of the system. */
const DayView = (): ReactElement => (
    <WidgetTime stored={DATA}>
        <WidgetLocation
            stored={DATA}
            system={{ latitude: 52.52, longitude: 13.405 }}
        >
            <WidgetAppointments stored={DATA}>
                <DateTimeDayViewCollection />
            </WidgetAppointments>
        </WidgetLocation>
    </WidgetTime>
);

/** A state as the host holds it. */
const reported = (id: string, val: string): Record<string, unknown> => ({ [`${id}.val`]: val, [`${id}.ts`]: NOW });

const datetimeDayViewScene: PreviewScene = {
    slug: 'datetime-day-view',
    component: DayView,
    widgetClass: DateTimeDayViewCollectionWidget,
    size: {
        width: DAY_VIEW_START.size.width + 2 * PADDING,
        height: DAY_VIEW_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            ...reported(IDS.termine, JSON.stringify(APPOINTMENTS)),
            ...reported(IDS.feiertagName, 'Day of German Unity'),
            ...reported(IDS.feiertagDatum, '2026-10-03'),
            ...reported(IDS.feiertagHeute, ''),
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimeDayViewScene;
