/**
 * Tagesring preview fixture.
 *
 * @module preview/scenes/datetime-day-ring
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung as it is meant to be read: the ring with day and night, the Jetzt-Marke, the hours, the time,
 * the date and sunrise and sunset in its centre, and three appointments of today as arcs with their legend below.
 * They are made up, and the list has no more than what a script must write (`widgets/families/datetime/shared/appointments`).
 */
import type { ReactElement } from 'react';

import DateTimeDayRingCollection from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollection';
import DateTimeDayRingCollectionWidget from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget';
import { DAY_RING_START } from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingPlan';
import { DAY_RING_LOCATION } from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingFields';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const APPOINTMENTS_ID = 'demo.0.calendar.table';

/** Three appointments of today that are still to come: the ring draws only those. */
const APPOINTMENTS = [
    { event: 'Dentist', _date: '2026-09-04T14:30:00+02:00', _end: '2026-09-04T15:30:00+02:00' },
    { event: 'Piano lesson', _date: '2026-09-04T16:15:00+02:00', _end: '2026-09-04T17:00:00+02:00' },
    { event: 'Dinner with Anna', _date: '2026-09-04T19:00:00+02:00', _end: '2026-09-04T22:00:00+02:00' },
];

const DATA = { termine: APPOINTMENTS_ID, zeitzone: 'Europe/Berlin', basePadding: 1, baseElevation: 4 };

/** The widget's body as its class puts it together, with Berlin as the location of the system. */
const DayRing = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={{ latitude: 52.52, longitude: 13.405 }}
        location={DAY_RING_LOCATION}
        appointments
    >
        <DateTimeDayRingCollection />
    </WidgetSources>
);

const datetimeDayRingScene: PreviewScene = {
    slug: 'datetime-day-ring',
    component: DayRing,
    widgetClass: DateTimeDayRingCollectionWidget,
    size: {
        width: DAY_RING_START.size.width + 2 * PADDING,
        height: DAY_RING_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            [`${APPOINTMENTS_ID}.val`]: JSON.stringify(APPOINTMENTS),
            [`${APPOINTMENTS_ID}.ts`]: NOW,
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimeDayRingScene;
