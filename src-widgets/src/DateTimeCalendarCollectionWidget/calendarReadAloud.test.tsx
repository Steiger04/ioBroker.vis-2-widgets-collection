/**
 * What a screen reader gets of the Kalender (ADR-0143 Nr. 7, 8; ADR-0135): each day a button with its whole date
 * and its additions — „heute“, the Feiertag, „1 Termin“/„n Termine“, none for no or unknown Termine —, nothing said
 * after a tap, the Tagesdetails as a list „Termine“ after the grid, their head line whole with the Stellmeldung
 * after the day, only what the stage shows, the focus on the operated day. At the widget seam, in eleven languages.
 *
 * @module DateTimeCalendarCollectionWidget/calendarReadAloud.test
 */
import { mountCalendar } from '../lib/testing/calendarScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ENGLISH from '../i18n/en.json';
import { icalWocheTable, MONTHS_ID, WEEK_ID } from '../lib/testing/calendarSource';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { readAloud } from '../lib/testing/readAloud';
import { translate } from '../lib/translate';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';

const { datum: DATUM } = SIMULATED_STELLWERT_IDS.kalender;
const BEFORE = PRUEFMOMENT - 60_000;

/** The German wording of keys newer than the catalogs (they are synced from `en.json`). */
const GERMAN_PENDING: Readonly<Record<string, string>> = {
    datetime_stellmeldung_wahl_unlesbar: 'Wahl unlesbar',
    datetime_stellmeldung_zeitzone_unbekannt: 'Zeitzone unbekannt',
    datetime_kalender_oeffnen: 'Kalender öffnen',
    datetime_platz_nur_angezeigt: 'Nicht beschreibbar, nur angezeigt: %s.',
    datetime_kalender_termine_few: '%s Termine',
    datetime_kalender_termine_many: '%s Termine',
};

/**
 * Lets the host translate into a language. A key newer than the catalogs falls back: German to the wording above,
 * the others to the English text.
 */
function speakIn(lang: string): void {
    speak(lang);
    const host = window.visRxWidget as unknown as { t: (key: string, ...args: string[]) => string };
    const catalog = host.t;
    host.t = (key, ...args) => {
        try {
            return catalog(key, ...args);
        } catch (error) {
            const pending =
                (lang === 'de' ? GERMAN_PENDING[key] : undefined) ?? (ENGLISH as Record<string, string>)[key];
            if (pending === undefined) {
                throw error;
            }
            return args.reduce((text, value) => text.replace('%s', value), pending);
        }
    };
}

/** Termine around the Prüfmoment, Friday 4 September 2026 in Berlin: six on it, Kur up to Thursday 17. */
const LIST = JSON.stringify([
    { event: 'Zahnarzt', _date: '2026-09-04T12:30:00.000Z', _end: '2026-09-04T13:30:00.000Z' },
    { event: 'Nachtschicht', _date: '2026-09-03T20:00:00.000Z', _end: '2026-09-04T04:00:00.000Z' },
    { event: 'Geburtstag', _date: '2026-09-03T22:00:00.000Z', _end: '2026-09-04T22:00:00.000Z', _allDay: true },
    { event: 'Messe', _date: '2026-09-02T22:00:00.000Z', _end: '2026-09-05T22:00:00.000Z', _allDay: true },
    { event: 'Kur', _date: '2026-09-01T22:00:00.000Z', _end: '2026-09-17T22:00:00.000Z', _allDay: true },
    { event: 'Seminar', _date: '2026-09-03T07:00:00.000Z', _end: '2026-09-08T15:00:00.000Z' },
    {
        event: 'Kirchweih',
        _date: '2026-09-11T22:00:00.000Z',
        _end: '2026-09-12T22:00:00.000Z',
        _allDay: true,
        _calName: 'Feiertage',
    },
]);
const TALL = { width: 480, height: 800 };

/** A Kalender of the list above in a language, tall enough for ten rows. */
const listed = (lang: string, data: Record<string, unknown> = {}): DateTimeScene => ({
    lang,
    box: TALL,
    data: { termine: MONTHS_ID, termineAnzahl: 10, feiertagskalender: 'Feiertage', ...data },
    values: reportedStates({ [MONTHS_ID]: LIST }),
});

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A writable date, bound as `YYYY-MM-DD`. */
const dated = (value: unknown): DateTimeScene => ({
    data: { datum: DATUM, datumObject: { _id: DATUM, type: 'string', write: true }, datumForm: 'YYYY-MM-DD' },
    values: reportedAt(BEFORE, { [DATUM]: value }),
});

const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

async function mount(lang: string, scene: DateTimeScene): Promise<MountedDateTimeWidget> {
    speakIn(lang);
    const widget = await mountCalendar({ lang, ...scene });
    await pass(0);
    return widget;
}

const dayOf = (widget: MountedDateTimeWidget, iso: string): HTMLElement =>
    widget.container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!;

/** The name of a day's button. */
const dayName = (widget: MountedDateTimeWidget, iso: string): string | null =>
    dayOf(widget, iso).getAttribute('aria-label');

/** Taps a day, with the focus on it. */
const tap = (widget: MountedDateTimeWidget, iso: string): Promise<void> =>
    act(async () => {
        dayOf(widget, iso).focus();
        dayOf(widget, iso).click();
        await Promise.resolve();
    });

/** The lists of the widget as they are read: each its name and its rows, the texts of a row joined by „ | “. */
const listsOf = (widget: MountedDateTimeWidget): string[][] =>
    [...widget.container.querySelectorAll('[role="list"]')].map(list => [
        list.getAttribute('aria-label') ?? '',
        ...Array.from(list.querySelectorAll('[role="listitem"]'), item => readAloud(item).join(' | ')),
    ]);

/** The head line of the Tagesdetails as it is read. */
const headSaid = (widget: MountedDateTimeWidget): string[] =>
    readAloud(widget.container.querySelector('[data-calendar-head]')!);

const liveRegionsOf = (widget: MountedDateTimeWidget): Element[] => [
    ...widget.container.querySelectorAll('[aria-live]'),
];

beforeEach(() => {
    setDeviceClock();
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('a day of the sheet', () => {
    it('is named by its whole date, then „heute“, its Feiertag and its count of Termine', async () => {
        const widget = await mount('de', listed('de'));

        expect(dayName(widget, '2026-09-04')).toBe('Freitag, 4. September 2026, heute, 6 Termine');
        expect(dayName(widget, '2026-09-08')).toBe('Dienstag, 8. September 2026, 2 Termine');
        expect(dayName(widget, '2026-09-17')).toBe('Donnerstag, 17. September 2026, 1 Termin');
        expect(dayName(widget, '2026-09-12')).toBe('Samstag, 12. September 2026, Kirchweih, 1 Termin');
        expect(dayName(widget, '2026-09-18')).toBe('Freitag, 18. September 2026');
    });

    it('has no addition beyond the Reichweite of the list, where its Termine are unknown', async () => {
        const week = reportedStates({ [WEEK_ID]: icalWocheTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });
        const widget = await mount('de', { data: { termine: WEEK_ID }, values: week });

        expect(dayName(widget, '2026-09-10')).toBe('Donnerstag, 10. September 2026, 1 Termin');
        expect(dayName(widget, '2026-09-11')).toBe('Freitag, 11. September 2026');
    });
});

describe('a tap', () => {
    it('says nothing: no announcement after the write and its echo', async () => {
        const widget = await mount('de', dated('2026-09-04'));

        await tap(widget, '2026-09-20');
        await pass(2000);

        expect(widget.writes.map(({ value }) => value)).toEqual(['2026-09-20']);
        expect(liveRegionsOf(widget)).toHaveLength(1);
        expect(liveRegionsOf(widget)[0].textContent).toBe('');
    });
});

describe('own paging', () => {
    it('says the new month after own paging', async () => {
        const widget = await mount('de', dated('2026-09-04'));

        await act(async () => {
            widget.container.querySelector<HTMLElement>('[data-sheet-page="forward"]')!.click();
            await Promise.resolve();
        });
        expect(liveRegionsOf(widget)[0].textContent).toBe('Oktober 2026');
    });
});

describe('the Tagesdetails', () => {
    it('follow the grid as a list „Termine“, each row its Zeitangabe written out and its title', async () => {
        const widget = await mount('de', listed('de'));

        expect(listsOf(widget)).toEqual([
            [
                'Termine',
                'ganztägig | Geburtstag',
                'bis Samstag | Messe',
                'bis Donnerstag, 17. September | Kur',
                'bis Dienstag | Seminar',
                'bis 06:00 | Nachtschicht',
                '14:30 | Zahnarzt',
            ],
        ]);
        const grid = widget.container.querySelector('[role="grid"]')!;
        const list = widget.container.querySelector('[role="list"]')!;
        expect(grid.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('read a quiet text as the only row, and have no list without a Terminquelle', async () => {
        const week = reportedStates({ [WEEK_ID]: icalWocheTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });
        const listedWeek = await mount('de', { data: { termine: WEEK_ID }, values: week });
        await tap(listedWeek, '2026-09-09');
        const without = await mount('de', {});

        expect(listsOf(listedWeek)).toEqual([['Termine', 'Nichts geplant']]);
        expect(listsOf(without)).toEqual([]);
    });

    it('read the head line whole: the day with its year, the Feiertag, the count where it stands', async () => {
        const today = await mount('de', {});
        const counted = await mount('de', listed('de', { termineAnzahl: 1 }));
        const holiday = await mount('de', listed('de'));
        await tap(holiday, '2026-09-12');

        expect(headSaid(today)).toEqual(['Freitag, 4. September 2026']);
        expect(headSaid(counted)).toEqual(['Freitag, 4. September 2026, 6 Termine']);
        expect(headSaid(holiday)).toEqual(['Samstag, 12. September 2026, Kirchweih']);
    });

    it('read the Stellmeldung after the day', async () => {
        const widget = await mount('de', dated('bald'));

        expect(headSaid(widget)).toEqual(['Freitag, 4. September 2026, Wahl unlesbar']);
    });
});

describe('the tile', () => {
    it('describes its surface by the whole day, its Feiertag and its count', async () => {
        const widget = await mount('de', { ...listed('de'), box: { width: 90, height: 90 } });
        const surface = widget.container.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!;
        const description = document.getElementById(surface.getAttribute('aria-describedby') ?? '')?.textContent;

        expect(surface.getAttribute('aria-label')).toBe('Kalender öffnen');
        expect(description).toBe('Freitag, 4. September 2026, 6 Termine');
    });
});

describe('the focus stays on the tapped day', () => {
    it('after the write and its echo', async () => {
        const widget = await mount('de', dated('2026-09-04'));

        await tap(widget, '2026-09-20');
        await pass(2000);

        expect(document.activeElement).toBe(dayOf(widget, '2026-09-20'));
    });

    it('on a Fremdänderung', async () => {
        const widget = await mount('de', dated('2026-09-04'));
        await tap(widget, '2026-09-20');
        await pass(2000);

        await widget.update({ values: reportedAt(PRUEFMOMENT + 5000, { [DATUM]: '2026-09-25' }) });
        await pass(100);

        expect(dayOf(widget, '2026-09-25').closest('[role="gridcell"]')!.getAttribute('aria-selected')).toBe('true');
        expect(document.activeElement).toBe(dayOf(widget, '2026-09-20'));
    });

    it('on „Nicht gespeichert“', async () => {
        const widget = await mount('de', { ...dated('2026-09-04'), answer: 'rejected' });

        await tap(widget, '2026-09-20');
        await pass(100);

        expect(liveRegionsOf(widget)[0].textContent).toBe('Nicht gespeichert');
        expect(document.activeElement).toBe(dayOf(widget, '2026-09-20'));
    });
});

describe.each(LANGUAGES)('in %s', lang => {
    const format = (options: Intl.DateTimeFormatOptions, iso: string): string =>
        new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).format(Date.parse(`${iso}T00:00:00Z`));

    it('names a day by its whole date and counts its Termine in words', async () => {
        const widget = await mount(lang, listed(lang));

        const name = dayName(widget, '2026-09-08') ?? '';
        expect(
            name.startsWith(format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, '2026-09-08')),
        ).toBe(true);
        expect(name).toMatch(/2\s?\p{L}/u);
        expect(name).not.toMatch(/datetime_/);
        expect(dayName(widget, '2026-09-17')).toMatch(/1\s?\p{L}/u);
    });

    it('reads the head line with the year and the rows with whole weekdays', async () => {
        const widget = await mount(lang, listed(lang));

        const [head] = headSaid(widget);
        expect(head).toContain('2026');
        expect(head).toContain(format({ weekday: 'long' }, '2026-09-04'));
        const rows = listsOf(widget)[0].slice(1);
        // After „bis“ the weekday stands in the form the catalog keeps for it.
        expect(rows[1]).toContain(translate('datetime_vorlesen_gerahmt_wochentag_6'));
        expect(rows[2]).toContain(translate('datetime_vorlesen_gerahmt_wochentag_4'));
        expect(rows[2]).toContain(format({ day: 'numeric', month: 'long' }, '2026-09-17'));
    });
});

describe('a row after „bis“', () => {
    it.each([
        ['ru', 'до субботы', 'до четверга, 17 сентября'],
        ['uk', 'до суботи', 'до четверга, 17 вересня'],
        ['pl', 'do soboty', 'do czwartku, 17 września'],
        ['de', 'bis Samstag', 'bis Donnerstag, 17. September'],
    ])('reads in %s the weekday in the case „bis“ asks for', async (lang, saturday, thursday) => {
        const widget = await mount(lang, listed(lang));

        const rows = listsOf(widget)[0].slice(1);
        expect(rows[1]).toContain(saturday);
        expect(rows[2]).toContain(thursday);
    });
});
