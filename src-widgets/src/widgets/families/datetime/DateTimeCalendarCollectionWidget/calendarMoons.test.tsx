/**
 * The Mondtage of the Kalender (ADR-0145 no. 5): off by default and then the sheet as before; on, every day of the
 * Monatsblatt with its moon at 21:00 in the Zone des Widgets, the days of a full or new moon standing out and read
 * aloud, the Tagesdetails with a main phase and its time, and the moons left out by the size with a Platzhinweis.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarMoons.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { moonInk, moonPhase } from '@/widgets/families/datetime/shared/moon';
import { icalMonateTable, MONTHS_ID } from '@/testing/calendarSource';
import { mountCalendar } from './calendarScene';
import type { MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { panelNote } from '@/testing/panelNote';
import { reportedStates } from '@/testing/reportedStates';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

const MOONS = { mondtageZeigen: true };
const TABLE = reportedStates({ [MONTHS_ID]: icalMonateTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });
const LIST = { termine: MONTHS_ID };

/** Room for one of two rows below a sheet with the KW column, without moons (12 px Inhaltsabstand a side). */
const ONE_OF_TWO = { width: 324, height: 339 };

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};

const cellOf = (root: ParentNode, iso: string): HTMLElement =>
    root.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.closest<HTMLElement>('[role="gridcell"]')!;
const moonOf = (root: ParentNode, iso: string): Element | null => cellOf(root, iso).querySelector('[data-sheet-moon]');
const moonsIn = (root: ParentNode): Element[] => Array.from(root.querySelectorAll('[data-sheet-moon]'));
/** The days whose moon stands out, with the main phase. */
const mainDays = (root: ParentNode): string[] =>
    Array.from(
        root.querySelectorAll('[data-sheet-moon-main]'),
        moon =>
            `${moon.closest('[role="gridcell"]')!.querySelector('[data-sheet-day]')!.getAttribute('data-sheet-day')} ${moon.getAttribute('data-sheet-moon-main')}`,
    );
/** The drawn crescent of a moon (happy-dom draws no picture: the crescent stays). */
const inkOf = (root: ParentNode, iso: string): string | null | undefined =>
    moonOf(root, iso)?.querySelector('path')?.getAttribute('d');
/** The crescent of a moment, in either ink. */
const inksAt = (iso: string, south = false): string[] =>
    [false, true].map(dark => moonInk(moonPhase(Date.parse(iso)), { south, dark }));

const tap = (widget: MountedDateTimeWidget, iso: string): Promise<void> =>
    act(async () => {
        widget.container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click();
        await Promise.resolve();
    });
const headOf = (root: ParentNode): Element => root.querySelector('[data-calendar-head]')!;

installDialogBoxObserver({ box: () => ({ width: 320, height: 420 }) });

beforeEach(() => setDeviceClock());

describe('the Mondtage switched off', () => {
    it('leave the sheet as it was: no moon, the same markup as without the field', async () => {
        const plain = await mountCalendar({ data: LIST, values: TABLE });
        const off = await mountCalendar({ data: { ...LIST, mondtageZeigen: false }, values: TABLE });

        expect(moonsIn(off.container)).toHaveLength(0);
        expect(off.container.querySelector('[data-month-sheet]')!.innerHTML).toBe(
            plain.container.querySelector('[data-month-sheet]')!.innerHTML,
        );
        expect(seenText(headOf(off.container))).toBe(seenText(headOf(plain.container)));
    });
});

describe('the Mondtage switched on', () => {
    it('show a moon in every cell of the six weeks', async () => {
        const widget = await mountCalendar({ data: MOONS });

        expect(widget.container.querySelectorAll('[data-sheet-day]')).toHaveLength(42);
        expect(moonsIn(widget.container)).toHaveLength(42);
    });

    it('draw the phase at 21:00 in the Zone des Widgets', async () => {
        const berlin = await mountCalendar({ data: MOONS });
        const losAngeles = await mountCalendar({ data: { ...MOONS, zeitzone: 'America/Los_Angeles' } });

        expect(inksAt('2026-09-18T19:00:00Z')).toContain(inkOf(berlin.container, '2026-09-18'));
        expect(inksAt('2026-09-19T04:00:00Z')).toContain(inkOf(losAngeles.container, '2026-09-18'));
        expect(inkOf(losAngeles.container, '2026-09-18')).not.toBe(inkOf(berlin.container, '2026-09-18'));
    });

    it('turn the moon round south of the equator, by the Standort of the system', async () => {
        const widget = await mountCalendar({ data: MOONS, system: { latitude: -33.87, longitude: 151.21 } });

        expect(inksAt('2026-09-18T19:00:00Z', true)).toContain(inkOf(widget.container, '2026-09-18'));
    });

    it('let the days of a full or new moon stand out — the day of the moment in the Zone des Widgets', async () => {
        // New moon 11 September 2026, 03:27 UTC: in Berlin on the 11th, in Los Angeles still on the 10th.
        const berlin = await mountCalendar({ data: MOONS });
        const losAngeles = await mountCalendar({ data: { ...MOONS, zeitzone: 'America/Los_Angeles' } });

        expect(mainDays(berlin.container)).toEqual(['2026-09-11 new', '2026-09-26 full', '2026-10-10 new']);
        expect(mainDays(losAngeles.container)).toEqual(['2026-09-10 new', '2026-09-26 full', '2026-10-10 new']);
    });

    it('name a full or new moon in what a screen reader reads of the cell, not a quarter', async () => {
        const widget = await mountCalendar({ data: MOONS });
        const label = (iso: string): string =>
            widget.container.querySelector(`[data-sheet-day="${iso}"]`)!.getAttribute('aria-label')!;

        expect(label('2026-09-26')).toContain('datetime_mond_vollmond');
        expect(label('2026-09-11')).toContain('datetime_mond_neumond');
        expect(label('2026-09-18')).not.toContain('datetime_mond');
        expect(label('2026-09-12')).not.toContain('datetime_mond');
    });

    it('name the main phase of the Blicktag with its time in the Tagesdetails, seen and read', async () => {
        const widget = await mountCalendar({ data: MOONS });
        // Today, 4 September 2026: the last quarter at 07:51 UTC.
        expect(seenText(headOf(widget.container))).toContain('datetime_mond_letztes_viertel 09:51');

        await tap(widget, '2026-09-26');
        expect(seenText(headOf(widget.container))).toContain('datetime_mond_vollmond 18:49');
        expect(headOf(widget.container).querySelector('[data-said]')!.textContent).toContain(
            'datetime_mond_vollmond 18:49',
        );

        await tap(widget, '2026-09-27');
        expect(seenText(headOf(widget.container))).not.toContain('datetime_mond');
    });

    it('name the main phase on the day of its moment in the Zone des Widgets, as the cell does', async () => {
        const widget = await mountCalendar({ data: { ...MOONS, zeitzone: 'America/Los_Angeles' } });

        await tap(widget, '2026-09-10');
        expect(seenText(headOf(widget.container))).toContain('datetime_mond_neumond 20:26');
        await tap(widget, '2026-09-11');
        expect(seenText(headOf(widget.container))).not.toContain('datetime_mond');
    });
});

describe('the Mondtage and the size', () => {
    it('go where the cells have no room for them, and the panel says why', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
        const widget = await mountCalendar({
            data: { ...MOONS, ...LIST, kalenderwocheZeigen: true, termineAnzahl: 2 },
            values: TABLE,
            box: ONE_OF_TWO,
            editMode: true,
        });

        expect(widget.container.querySelector('[data-month-sheet]')).not.toBeNull();
        expect(moonsIn(widget.container)).toHaveLength(0);
        expect(mainDays(widget.container)).toEqual([]);
        expect(note()).toBe('datetime_platz_groesse(datetime_mondtage)');
    });

    it('stand in the Mini-Dialog where the widget leaves them out', async () => {
        const widget = await mountCalendar({
            data: { ...MOONS, ...LIST, kalenderwocheZeigen: true, termineAnzahl: 2 },
            values: TABLE,
            box: ONE_OF_TWO,
        });
        await act(async () => {
            widget.container.querySelector<HTMLElement>('[data-calendar-open]')!.click();
            await Promise.resolve();
        });

        expect(moonsIn(document.body.querySelector('[role="dialog"]')!)).toHaveLength(42);
    });
});
