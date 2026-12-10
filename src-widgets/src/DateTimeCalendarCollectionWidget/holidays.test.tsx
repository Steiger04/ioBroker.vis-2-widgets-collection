/**
 * The Feiertage of the Kalender (ADR-0139 no. 8): from the family's fields and from the Feiertagskalender — entries of
 * the same Terminquelle with that `_calName` —, drawn like a Sunday, named in the head line and read aloud, without a
 * Terminmarke and not counted as Termine.
 *
 * @module DateTimeCalendarCollectionWidget/holidays.test
 */
import { createTheme } from '@mui/material';
import { act, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    HOLIDAY_CALENDAR,
    HOLIDAY_FIELDS,
    HOLIDAY_IDS,
    icalMonateTable,
    MONTHS_ID,
} from '../lib/testing/calendarSource';
import { mountCalendar } from '../lib/testing/calendarScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { reportedStates } from '../lib/testing/reportedStates';
import { renderComponent } from '../lib/testing/testHarness';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

beforeEach(() => setDeviceClock());

const WHEN = { today: '2026-09-04', zone: 'Europe/Berlin' };
const TABLE = icalMonateTable(WHEN);
const LIST = { termine: MONTHS_ID, feiertagskalender: HOLIDAY_CALENDAR };

const headOf = (container: HTMLElement): string | undefined => {
    const head = container.querySelector('[data-calendar-head]');
    return head ? seenText(head).replace(/\s/g, ' ') : undefined;
};
const rowsOf = (container: HTMLElement): string[] =>
    Array.from(container.querySelectorAll('[data-calendar-row]'), row => seenText(row).replace(/\s+/g, ' ').trim());
const dayOf = (container: HTMLElement, iso: string): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!;
const tap = (container: HTMLElement, iso: string): void => act(() => void dayOf(container, iso).click());
const hasMark = (container: HTMLElement, iso: string): boolean =>
    getComputedStyle(dayOf(container, iso).querySelector('[data-mark="termin"]')!).visibility !== 'hidden';
/** The colour of a day's number: a Sunday's and a Feiertag's are the label colour of the Neutralstufe. */
const numberColour = (container: HTMLElement, iso: string): string =>
    getComputedStyle(dayOf(container, iso).querySelector('[data-mark="number"]')!).color;

describe('the Feiertagskalender', () => {
    it('turns its entries into Feiertage: like a Sunday, named, without a mark, not counted', async () => {
        const { container } = await mountCalendar({ data: LIST, values: reportedStates({ [MONTHS_ID]: TABLE }) });

        expect(hasMark(container, '2026-09-12')).toBe(false);
        expect(numberColour(container, '2026-09-12')).toBe(numberColour(container, '2026-09-13'));
        expect(numberColour(container, '2026-09-12')).not.toBe(numberColour(container, '2026-09-11'));
        expect(dayOf(container, '2026-09-12').getAttribute('aria-label')).toBe(
            'Samstag, 12. September 2026, Kirchweih',
        );

        tap(container, '2026-09-12');
        expect(headOf(container)).toBe('Samstag, 12. September · Kirchweih');
        expect(rowsOf(container)).toEqual(['datetime_nichts_geplant_tag']);
    });

    it('turns them back into Termine once the calendar is renamed in ical, and says nothing in the panel', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'termine');
        const renamed = TABLE.replaceAll(`"_calName":"${HOLIDAY_CALENDAR}"`, '"_calName":"Feiertage Bayern"');
        const { container } = await mountCalendar({
            data: LIST,
            values: reportedStates({ [MONTHS_ID]: renamed }),
            editMode: true,
        });
        act(() => void vi.advanceTimersByTime(5000));

        expect(hasMark(container, '2026-09-12')).toBe(true);
        tap(container, '2026-09-12');
        expect([headOf(container), rowsOf(container)]).toEqual([
            'Samstag, 12. September',
            ['datetime_ganztaegig Kirchweih'],
        ]);
        expect(note()).toBeUndefined();
    });

    it('is none while the field is empty: every entry is a Termin', async () => {
        const { container } = await mountCalendar({
            data: { termine: MONTHS_ID },
            values: reportedStates({ [MONTHS_ID]: TABLE }),
        });

        expect(hasMark(container, '2026-09-12')).toBe(true);
    });
});

describe('the Feiertage of the family fields', () => {
    const holidays = (name: string, date: string, today = ''): Record<string, unknown> => ({
        ...reportedStates({ [MONTHS_ID]: TABLE, [HOLIDAY_IDS.name]: name, [HOLIDAY_IDS.date]: date }),
        ...reportedStates({ [HOLIDAY_IDS.today]: today }, PRUEFMOMENT - 60_000),
    });

    it("name today's and the next one on their days", async () => {
        const { container } = await mountCalendar({
            data: { ...LIST, ...HOLIDAY_FIELDS },
            values: holidays('Weltkindertag', '20.09.2026', 'Stadtfeiertag'),
        });

        expect(headOf(container)).toBe('Freitag, 4. September · Stadtfeiertag');
        tap(container, '2026-09-20');
        expect(headOf(container)).toBe('Sonntag, 20. September · Weltkindertag');
        expect(dayOf(container, '2026-09-20').getAttribute('aria-label')).toMatch(
            /^Sonntag, 20. September 2026, Weltkindertag/,
        );
    });

    it('give one name a day: a day both sources name keeps the one of the fields', async () => {
        const { container } = await mountCalendar({
            data: { ...LIST, ...HOLIDAY_FIELDS },
            values: holidays('Kirchweih', '12.09.2026'),
        });

        tap(container, '2026-09-12');
        expect(headOf(container)).toBe('Samstag, 12. September · Kirchweih');
    });
});

describe('the suggestions of the field „Feiertagskalender“', () => {
    interface Field {
        name: string;
        component: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => ReactElement;
    }

    /** The field as the panel shows it for the selected widgets, opened: the names it suggests. */
    const suggested = (selectedWidgets: readonly string[]): string[] => {
        const fields = DateTimeCalendarCollectionWidget.getWidgetInfo().visAttrs.flatMap(
            group => group.fields as unknown as Field[],
        );
        const field = fields.find(({ name }) => name === 'feiertagskalender')!;
        const props = { context: { theme: createTheme() }, selectedWidgets, widgets: {} };
        const { container } = renderComponent(
            () => field.component(field, { termine: MONTHS_ID }, () => undefined, props),
            {},
        );
        const input = container.querySelector('input')!;
        act(() => {
            input.focus();
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        });
        return Array.from(document.querySelectorAll('[role="option"]'), option => option.textContent);
    };

    it('are the calendar names of the list, as the widget on the canvas tells them', async () => {
        await mountCalendar({
            data: { termine: MONTHS_ID },
            values: reportedStates({ [MONTHS_ID]: TABLE }),
            editMode: true,
        });

        expect(suggested(['w000001'])).toEqual([HOLIDAY_CALENDAR, 'privat']);
    });

    it('are none with several widgets selected', async () => {
        await mountCalendar({
            data: { termine: MONTHS_ID },
            values: reportedStates({ [MONTHS_ID]: TABLE }),
            editMode: true,
        });

        expect(suggested(['w000001', 'w000002'])).toEqual([]);
    });
});
