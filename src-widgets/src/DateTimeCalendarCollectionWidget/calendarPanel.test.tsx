/**
 * What the Kalender tells its attribute panel: the Reichweite of its list beyond the month it shows, and the calendar
 * names of its list for the Feiertagskalender.
 *
 * @module DateTimeCalendarCollectionWidget/calendarPanel.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { icalMonateTable, icalWocheTable, MONTHS_ID, WEEK_ID } from '../lib/testing/calendarSource';
import { mountCalendar } from '../lib/testing/calendarScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { reportedStates } from '../lib/testing/reportedStates';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

beforeEach(() => setDeviceClock());

const WHEN = { today: '2026-09-04', zone: 'Europe/Berlin' };
const page = (container: HTMLElement, way: 'back' | 'forward'): void =>
    act(() => void container.querySelector<HTMLElement>(`[data-sheet-page="${way}"]`)!.click());

describe('the note on the Reichweite', () => {
    it('names the last day of a list of seven days, as the month reaches beyond it', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'reichweite');
        await mountCalendar({
            data: { termine: WEEK_ID },
            values: reportedStates({ [WEEK_ID]: icalWocheTable(WHEN) }),
            editMode: true,
        });

        expect(note()).toBe('datetime_kalender_reichweite(Do., 10. Sept.)');
    });

    it('stands only while the shown month reaches beyond the list', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'reichweite');
        const { container } = await mountCalendar({
            data: { termine: MONTHS_ID },
            values: reportedStates({ [MONTHS_ID]: icalMonateTable(WHEN) }),
            editMode: true,
        });
        expect(note()).toBeUndefined();

        page(container, 'forward');
        page(container, 'forward');
        expect(note()).toBeUndefined();
        page(container, 'forward');
        expect(note()).toBe('datetime_kalender_reichweite(Mo., 30. Nov.)');
        page(container, 'back');
        expect(note()).toBeUndefined();
    });

    it('says nothing without a list one can read', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'reichweite');
        await mountCalendar({
            data: { termine: WEEK_ID },
            values: reportedStates({ [WEEK_ID]: 'nonsense' }),
            editMode: true,
        });

        expect(note()).toBeUndefined();
    });
});

describe('the notes on the list', () => {
    it('are those of the Tagesblick: a list that is missing says so after five seconds', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'termine');
        await mountCalendar({ data: { termine: WEEK_ID }, values: {}, editMode: true });
        expect(note()).toBeUndefined();

        act(() => void vi.advanceTimersByTime(5000));
        expect(note()).toBe('datetime_ausfall_termine_fehlt');
    });
});
