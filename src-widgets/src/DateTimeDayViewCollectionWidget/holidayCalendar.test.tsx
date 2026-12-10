/**
 * The Feiertagskalender of the Tagesblick (ADR-0139 Nachtrag 2026-12-08 no. 1): entries of the Terminquelle with that
 * `_calName` are Feiertage, no Termine; the holiday line shows today's, else the next one of both sources.
 *
 * @module DateTimeDayViewCollectionWidget/holidayCalendar.test
 */
import { createTheme } from '@mui/material';
import { act, type ReactElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
    APPOINTMENTS_ID,
    HOLIDAY_CALENDAR,
    HOLIDAY_FIELDS,
    HOLIDAY_IDS,
    icalTable,
} from '../lib/testing/calendarSource';
import { mountDayView } from '../lib/testing/dayViewScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { reportedStates } from '../lib/testing/reportedStates';
import { renderComponent } from '../lib/testing/testHarness';
import DateTimeDayViewCollectionWidget from './DateTimeDayViewCollectionWidget';

beforeEach(() => setDeviceClock());

const WITH_CALENDAR = { termine: APPOINTMENTS_ID, feiertagskalender: HOLIDAY_CALENDAR };
const BOX = { width: 480, height: 800 };

/** An entry of the list as ical writes it, in a calendar. */
const entry = (event: string, date: string, calendar = 'privat'): Record<string, unknown> => ({
    event,
    _date: date,
    _allDay: !date.includes('T'),
    _calName: calendar,
});

/** What the host holds of the list. */
const list = (...entries: Record<string, unknown>[]): Record<string, unknown> =>
    reportedStates({ [APPOINTMENTS_ID]: JSON.stringify(entries) });

/** What the host holds of the family's holiday fields; today's was written today. */
const fields = (name: string, date: string, today = ''): Record<string, unknown> => ({
    ...reportedStates({ [HOLIDAY_IDS.name]: name, [HOLIDAY_IDS.date]: date }),
    ...reportedStates({ [HOLIDAY_IDS.today]: today }, PRUEFMOMENT - 60_000),
});

/** The lines one sees; nothing without a list. */
function linesOf(container: HTMLElement): string[] | undefined {
    const list = container.querySelector('[data-datetime-appointments]');
    return list ? Array.from(list.children, ({ textContent }) => textContent.replace(/\s/g, ' ')) : undefined;
}

describe('the Feiertagskalender of the Tagesblick', () => {
    it('turns its entries into the holiday line, out of the Termine', async () => {
        const { container } = await mountDayView({
            data: WITH_CALENDAR,
            values: list(entry('Kirchweih', '2026-09-05', HOLIDAY_CALENDAR), entry('Flohmarkt', '2026-09-06')),
            box: BOX,
        });

        expect(linesOf(container)).toEqual(['So Flohmarkt', 'morgen Kirchweih']);
    });

    it('keeps its room for the holiday line beside as many Termine as are set', async () => {
        const { container } = await mountDayView({
            data: WITH_CALENDAR,
            values: reportedStates({
                [APPOINTMENTS_ID]: JSON.stringify([
                    ...JSON.parse(icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' })),
                    entry('Kirchweih', '2026-09-05', HOLIDAY_CALENDAR),
                ]),
            }),
            box: BOX,
        });

        expect(linesOf(container)).toEqual([
            '14:30 Zahnarzt',
            '18:00 Paket abholen',
            'datetime_bis(17:00) Homeoffice',
            'morgen Kirchweih',
        ]);
    });

    it('shows its holiday where it comes before the next one of the fields', async () => {
        const { container } = await mountDayView({
            data: { ...WITH_CALENDAR, ...HOLIDAY_FIELDS },
            values: {
                ...list(entry('Kirchweih', '2026-09-12', HOLIDAY_CALENDAR)),
                ...fields('Tag der Deutschen Einheit', '03.10.2026'),
            },
            box: BOX,
        });

        expect(linesOf(container)).toEqual(['Sa., 12. Sept. Kirchweih']);
    });

    it("shows today's of the fields before a later one of its own", async () => {
        const { container } = await mountDayView({
            data: { ...WITH_CALENDAR, ...HOLIDAY_FIELDS },
            values: {
                ...list(entry('Kirchweih', '2026-09-05', HOLIDAY_CALENDAR)),
                ...fields('Tag der Deutschen Einheit', '03.10.2026', 'Stadtfeiertag'),
            },
            box: BOX,
        });

        expect(linesOf(container)).toEqual(['heute Stadtfeiertag']);
    });

    it('gives one name a day: a day both sources name keeps the one of the fields', async () => {
        const { container } = await mountDayView({
            data: { ...WITH_CALENDAR, ...HOLIDAY_FIELDS },
            values: {
                ...list(entry('Kirchweih (Kalender)', '2026-09-12', HOLIDAY_CALENDAR)),
                ...fields('Kirchweih', '12.09.2026'),
            },
            box: BOX,
        });

        expect(linesOf(container)).toEqual(['Sa., 12. Sept. Kirchweih']);
    });

    it('is none while the field is empty: every entry is a Termin', async () => {
        const { container } = await mountDayView({
            data: { termine: APPOINTMENTS_ID, feiertagskalender: '' },
            values: list(entry('Kirchweih', '2026-09-05', HOLIDAY_CALENDAR)),
            box: BOX,
        });

        expect(linesOf(container)).toEqual(['morgen Kirchweih']);
        expect(container.querySelectorAll('[data-datetime-appointments] > *')).toHaveLength(1);
    });
});

describe('the field „Feiertagskalender“ of the Tagesblick', () => {
    interface Field {
        name: string;
        hidden?: (data: Record<string, unknown>) => boolean;
        component: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => ReactElement;
    }

    const field = (): Field =>
        DateTimeDayViewCollectionWidget.getWidgetInfo()
            .visAttrs.flatMap(group => group.fields as unknown as Field[])
            .find(({ name }) => name === 'feiertagskalender')!;

    /** The field as the panel shows it for the selected widgets, opened: the names it suggests. */
    const suggested = (selectedWidgets: readonly string[]): string[] => {
        const props = { context: { theme: createTheme() }, selectedWidgets, widgets: {} };
        const { container } = renderComponent(
            () => field().component(field(), { termine: APPOINTMENTS_ID }, () => undefined, props),
            {},
        );
        const input = container.querySelector('input')!;
        act(() => {
            input.focus();
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        });
        return Array.from(document.querySelectorAll('[role="option"]'), option => option.textContent);
    };

    const CALENDARS = list(entry('Kirchweih', '2026-09-05', HOLIDAY_CALENDAR), entry('Flohmarkt', '2026-09-06'));

    it('shows only once a list is chosen', () => {
        expect(field().hidden?.({})).toBe(true);
        expect(field().hidden?.({ termine: APPOINTMENTS_ID })).toBe(false);
    });

    it('suggests the calendar names of the list, as the widget on the canvas tells them', async () => {
        await mountDayView({ data: { termine: APPOINTMENTS_ID }, values: CALENDARS, editMode: true });

        expect(suggested(['w000001'])).toEqual([HOLIDAY_CALENDAR, 'privat']);
    });

    it('suggests none with several widgets selected', async () => {
        await mountDayView({ data: { termine: APPOINTMENTS_ID }, values: CALENDARS, editMode: true });

        expect(suggested(['w000001', 'w000002'])).toEqual([]);
    });
});
