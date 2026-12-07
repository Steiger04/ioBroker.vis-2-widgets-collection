/**
 * The Kalender, rendered from raw data: its Monatsblatt and the Tagesdetails of its Blicktag.
 *
 * @module DateTimeCalendarCollectionWidget/calendar.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { icalMonateTable, icalWocheTable, MONTHS_ID, WEEK_ID } from '../lib/testing/calendarSource';
import { mountCalendar } from '../lib/testing/calendarScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { speak } from '../lib/testing/hostLanguage';
import { reportedStates } from '../lib/testing/reportedStates';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

/** The host's stand-in: without a catalog it writes the key and its values. */
const HOST_T = window.visRxWidget.t;

beforeEach(() => {
    setDeviceClock();
    window.visRxWidget.t = HOST_T;
});

/** The title of the month the sheet shows. */
const monthOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-month-sheet] [role="grid"]')?.getAttribute('aria-label');

/** The head line of the Tagesdetails. */
const headOf = (container: HTMLElement): string | undefined => {
    const head = container.querySelector('[data-calendar-head]');
    return head ? seenText(head).replace(/\s/g, ' ') : undefined;
};

/** The list over months at the Prüfmoment, its server in Berlin. */
const MONTHS = { termine: MONTHS_ID };
const MONTHS_TABLE = reportedStates({ [MONTHS_ID]: icalMonateTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });

/** The days of the sheet that carry a Terminmarke, as ISO dates. */
const markedDays = (container: HTMLElement): string[] =>
    Array.from(container.querySelectorAll<HTMLElement>('[data-mark="termin"]'))
        .filter(mark => mark.style.visibility !== 'hidden' && getComputedStyle(mark).visibility !== 'hidden')
        .map(mark => mark.closest('[data-sheet-day]')!.getAttribute('data-sheet-day')!);

/** The rows of the Tagesdetails: their Zeitangabe and title, or a quiet text alone. */
const rowsOf = (container: HTMLElement): string[] =>
    Array.from(container.querySelectorAll('[data-calendar-row]'), row => seenText(row).replace(/\s+/g, ' ').trim());

/** Taps a day of the sheet. */
const tap = (container: HTMLElement, iso: string): void =>
    act(() => void container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click());

describe('the Kalender', () => {
    it('draws its own sheet: no MUI picker surface in the DOM', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        expect(
            document.querySelector('[class*="MuiPicker"], [class*="MuiDateCalendar"], [class*="MuiDayCalendar"]'),
        ).toBeNull();
        expect(container.querySelector('[data-month-sheet]')).not.toBeNull();
    });

    it("shows today's month, and below it today in words", async () => {
        const { container } = await mountCalendar();

        expect(monthOf(container)).toBe('September 2026');
        expect(headOf(container)).toBe('Freitag, 4. September');
    });
});

describe('the Terminmarken', () => {
    it('mark every day of the list a Termin lies on, also foreign days of a Termin across the end of the month', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        expect(markedDays(container)).toEqual([
            '2026-09-12',
            '2026-09-20',
            '2026-09-29',
            '2026-09-30',
            '2026-10-01',
            '2026-10-02',
            '2026-10-11',
        ]);
    });

    it('stay away without a list', async () => {
        const { container } = await mountCalendar({ values: MONTHS_TABLE });

        expect(markedDays(container)).toEqual([]);
    });
});

describe('the Tagesdetails', () => {
    it('show the Termine of the tapped day, all-day ones first', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        tap(container, '2026-09-20');
        expect(headOf(container)).toBe('Sonntag, 20. September');
        expect(rowsOf(container)).toEqual(['datetime_ganztaegig Gartentag', '16:00 Elternsprechtag']);
    });

    it('say „Nichts geplant“ on an empty day within the Reichweite, „Termine unbekannt“ beyond it', async () => {
        const week = reportedStates({ [WEEK_ID]: icalWocheTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });
        const { container } = await mountCalendar({ data: { termine: WEEK_ID }, values: week });

        tap(container, '2026-09-09');
        expect(rowsOf(container)).toEqual(['datetime_nichts_geplant_tag']);
        tap(container, '2026-09-10');
        expect(rowsOf(container)).toEqual(['20:00 Kinoabend']);
        // Day 8 of seven: the list does not say.
        tap(container, '2026-09-11');
        expect(rowsOf(container)).toEqual(['datetime_termine_unbekannt']);
    });

    it('have only their head line without a Terminquelle, and no quiet text', async () => {
        const { container } = await mountCalendar();

        expect(headOf(container)).toBe('Freitag, 4. September');
        expect(rowsOf(container)).toEqual([]);
    });

    it('name the number of Termine in the head line where they have fewer rows', async () => {
        const { container } = await mountCalendar({ data: { ...MONTHS, termineAnzahl: 1 }, values: MONTHS_TABLE });

        tap(container, '2026-09-20');
        expect(headOf(container)).toBe('Sonntag, 20. September · datetime_kalender_termine_other(2)');
        expect(rowsOf(container)).toEqual(['datetime_ganztaegig Gartentag']);
    });

    it('take two head lines in Hoch where one does not hold the day and what follows it: the count below the day', async () => {
        // As wide as Chrome measures pt; the sheet at the start size leaves one line too narrow for both.
        const { container } = await mountCalendar({
            data: { ...MONTHS, termineAnzahl: 1 },
            values: MONTHS_TABLE,
            box: { width: 312, height: 400 },
            textWidths: { dayLong: 17.79, dayShort: 11.4, after: 12.9, when: 9.17 },
        });

        tap(container, '2026-09-20');
        const head = container.querySelector<HTMLElement>('[data-calendar-head]')!;
        const after = head.querySelector('[data-calendar-after]')!;
        expect(parseFloat(head.style.height || getComputedStyle(head).height)).toBeGreaterThan(30);
        expect(seenText(after)).toBe('datetime_kalender_termine_other(2)');
        expect(seenText(head).replace(/\s/g, ' ')).toBe('Sonntag, 20. Septemberdatetime_kalender_termine_other(2)');
    });

    it.each([
        ['ru', 2],
        ['uk', 5],
        ['pl', 22],
    ])(
        'count the Termine in %s in the plural form %s asks for, from the catalog every language is synced from',
        async (lang, count) => {
            // The catalog of every language carries the keys of `en.json`; a missing plural form would show its key.
            speak('en');
            const list = JSON.stringify(
                Array.from({ length: count }, (_, index) => ({
                    event: `Termin ${index}`,
                    _date: '2026-09-04T16:00:00.000Z',
                    _end: '2026-09-04T17:00:00.000Z',
                })),
            );
            const { container } = await mountCalendar({
                lang,
                data: { ...MONTHS, termineAnzahl: 1 },
                values: reportedStates({ [MONTHS_ID]: list }),
            });

            expect(headOf(container)).toMatch(new RegExp(`· ${count} appointments$`));
        },
    );

    it('name the year only outside the year of today', async () => {
        const { container } = await mountCalendar();

        act(() => void container.querySelector<HTMLElement>('[data-sheet-page="back"]')!.click());
        for (let month = 0; month < 8; month++) {
            act(() => void container.querySelector<HTMLElement>('[data-sheet-page="back"]')!.click());
        }
        tap(container, '2025-12-31');
        expect(headOf(container)).toBe('Mittwoch, 31. Dezember 2025');
    });
});

describe('the Zeitangabe of a row, from the Blicktag', () => {
    const list = JSON.stringify([
        { event: 'Zahnarzt', _date: '2026-09-04T12:30:00.000Z', _end: '2026-09-04T13:30:00.000Z' },
        { event: 'Nachtschicht', _date: '2026-09-03T20:00:00.000Z', _end: '2026-09-04T04:00:00.000Z' },
        { event: 'Geburtstag', _date: '2026-09-03T22:00:00.000Z', _end: '2026-09-04T22:00:00.000Z', _allDay: true },
        { event: 'Messe', _date: '2026-09-02T22:00:00.000Z', _end: '2026-09-05T22:00:00.000Z', _allDay: true },
        { event: 'Kur', _date: '2026-09-01T22:00:00.000Z', _end: '2026-09-17T22:00:00.000Z', _allDay: true },
        { event: 'Seminar', _date: '2026-09-03T07:00:00.000Z', _end: '2026-09-08T15:00:00.000Z' },
    ]);
    const values = reportedStates({ [MONTHS_ID]: list });
    const TALL = { width: 480, height: 800 };

    it('is the beginning, „bis“ an end today, „ganztägig“, or „bis“ a later day — never „morgen“', async () => {
        const { container } = await mountCalendar({ data: { ...MONTHS, termineAnzahl: 10 }, values, box: TALL });

        expect(rowsOf(container)).toEqual([
            'datetime_ganztaegig Geburtstag',
            'datetime_bis(Sa) Messe',
            'datetime_bis(Do., 17. Sept.) Kur',
            'datetime_bis(Di) Seminar',
            'datetime_bis(06:00) Nachtschicht',
            '14:30 Zahnarzt',
        ]);
    });

    it('is „ganztägig“ on the last day of an all-day Termin', async () => {
        const { container } = await mountCalendar({ data: { ...MONTHS, termineAnzahl: 10 }, values, box: TALL });

        tap(container, '2026-09-05');
        expect(rowsOf(container)).toContain('datetime_ganztaegig Messe');
    });

    it('marks what is over', async () => {
        const { container } = await mountCalendar({ data: { ...MONTHS, termineAnzahl: 10 }, values, box: TALL });
        const over = Array.from(container.querySelectorAll('[data-calendar-row][data-over]'), row =>
            seenText(row).replace(/\s+/g, ' ').trim(),
        );

        expect(over).toEqual(['datetime_bis(06:00) Nachtschicht']);
    });
});

describe('the Blicktag', () => {
    const MINUTE = 60_000;
    const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
    /** The days drawn with a disc of a tone. */
    const discs = (container: HTMLElement, tone: string): string[] =>
        Array.from(container.querySelectorAll(`[data-mark="disc"][data-tone="${tone}"]`), disc =>
            disc.closest('[data-sheet-day]')!.getAttribute('data-sheet-day')!,
        );
    const todayOf = (container: HTMLElement): string | null | undefined =>
        container.querySelector('[aria-current="date"]')?.getAttribute('data-sheet-day');

    it('is set by a tap without a date: a tinted disc, never a filled one', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        tap(container, '2026-09-20');
        expect([discs(container, 'viewed'), discs(container, 'chosen')]).toEqual([['2026-09-20'], []]);
        // Today is no viewed day of its own.
        tap(container, '2026-09-04');
        expect([discs(container, 'viewed'), headOf(container)]).toEqual([[], 'Freitag, 4. September']);
    });

    it('comes back to today two to three minutes after the last input', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        tap(container, '2026-09-20');
        pass(2 * MINUTE - 1000);
        expect(headOf(container)).toBe('Sonntag, 20. September');
        pass(MINUTE + 1000);
        expect([headOf(container), discs(container, 'viewed')]).toEqual(['Freitag, 4. September', []]);
    });

    it('comes back with the sheet paged away, to the month of today', async () => {
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });

        act(() => void container.querySelector<HTMLElement>('[data-sheet-page="forward"]')!.click());
        tap(container, '2026-10-11');
        expect(monthOf(container)).toBe('Oktober 2026');
        pass(3 * MINUTE);
        expect([monthOf(container), headOf(container)]).toEqual(['September 2026', 'Freitag, 4. September']);
    });

    it('walks with today at midnight, as the ring does', async () => {
        setDeviceClock(PRUEFMOMENT + (9 * 60 + 54) * MINUTE);
        const { container } = await mountCalendar({ data: MONTHS, values: MONTHS_TABLE });
        expect([headOf(container), todayOf(container)]).toEqual(['Freitag, 4. September', '2026-09-04']);

        pass(MINUTE);
        expect([headOf(container), todayOf(container)]).toEqual(['Samstag, 5. September', '2026-09-05']);
    });
});
