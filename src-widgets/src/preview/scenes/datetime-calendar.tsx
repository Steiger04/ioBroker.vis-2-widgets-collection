/**
 * Kalender preview fixture.
 *
 * @module preview/scenes/datetime-calendar
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung as it is meant to be read: the month sheet with the calendar weeks, today's ring and a mark under
 * every day with appointments (one of them over the end of the month), the bound date stored as Saturday,
 * 12 September, and below the sheet the details of that day with its holiday from the holiday calendar, three rows
 * and the count of its four appointments. The data
 * follow the list over months of the tests (`testing/calendarSource`, a holiday calendar in it) and are made up;
 * the binding is stored with its object and form, so the Lese-Naht reads nothing through the socket.
 */
import type { ReactElement } from 'react';

import DateTimeCalendarCollection from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/DateTimeCalendarCollection';
import DateTimeCalendarCollectionWidget from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/DateTimeCalendarCollectionWidget';
import { CALENDAR_START } from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarPlan';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const IDS = {
    termine: 'demo.0.calendar.table',
    datum: 'demo.0.calendar.date',
};

/** The name (`_calName`) of the holiday calendar in the list. */
const HOLIDAYS = 'Holidays';

const APPOINTMENTS = [
    { event: 'Dentist', _date: '2026-09-04T14:30:00+02:00', _end: '2026-09-04T15:30:00+02:00' },
    { event: 'Piano lesson', _date: '2026-09-08T16:15:00+02:00', _end: '2026-09-08T17:00:00+02:00' },
    { event: 'Parish fair', _date: '2026-09-12', _end: '2026-09-13', _calName: HOLIDAYS },
    { event: 'Flea market', _date: '2026-09-12', _end: '2026-09-13' },
    { event: 'Pick up the bike', _date: '2026-09-12T10:00:00+02:00', _end: '2026-09-12T10:30:00+02:00' },
    { event: 'Coffee at the fair', _date: '2026-09-12T15:00:00+02:00', _end: '2026-09-12T16:00:00+02:00' },
    { event: 'Dinner with Anna', _date: '2026-09-12T19:00:00+02:00', _end: '2026-09-12T22:00:00+02:00' },
    { event: 'Garden day', _date: '2026-09-20', _end: '2026-09-21' },
    { event: 'Parents’ evening', _date: '2026-09-23T19:00:00+02:00', _end: '2026-09-23T20:30:00+02:00' },
    // Over the end of the month: its last days and the first two of the next.
    { event: 'Holiday by the Baltic Sea', _date: '2026-09-29', _end: '2026-10-03' },
    { event: 'Concert', _date: '2026-10-05T20:00:00+02:00', _end: '2026-10-05T22:30:00+02:00' },
];

const DATA = {
    ...IDS,
    datumObject: { _id: IDS.datum, type: 'string', write: true },
    datumForm: 'YYYY-MM-DD',
    feiertagskalender: HOLIDAYS,
    kalenderwocheZeigen: true,
    zeitzone: 'Europe/Berlin',
    basePadding: 1,
    baseElevation: 4,
};

/** The week starts on Monday, as the system setting of a household in Berlin says. */
const SYSTEM = { firstDayOfWeek: 'monday' };

/** The widget's body as its class puts it together. */
const Calendar = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={undefined}
        appointments
    >
        <DateTimeCalendarCollection weekStart={weekStartOf(SYSTEM, 'en')} />
    </WidgetSources>
);

/** A state as the host holds it. */
const reported = (id: string, val: string): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ts`]: NOW,
    [`${id}.lc`]: NOW,
});

const datetimeCalendarScene: PreviewScene = {
    slug: 'datetime-calendar',
    component: Calendar,
    widgetClass: DateTimeCalendarCollectionWidget,
    size: {
        width: CALENDAR_START.size.width + 2 * PADDING,
        height: CALENDAR_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            ...reported(IDS.termine, JSON.stringify(APPOINTMENTS)),
            ...reported(IDS.datum, '2026-09-12'),
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimeCalendarScene;
