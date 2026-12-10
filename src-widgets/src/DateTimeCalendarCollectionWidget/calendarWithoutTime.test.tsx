/**
 * The Kalender without a time that could be wrong (ADR-0143 no. 6, ADR-0135 Nachtrag „without a known today“,
 * ADR-0139): without a known today no Heute mark, the „Heute“ button inactive, the home month that of the Wahl, else
 * of the device clock; no Blicktag „heute“ — the head line shows „–“ until a day is tapped or a Wahl holds —, the
 * Reichweite begins at the earliest entry, „Vergangenheit sperren“ locks nothing. A Wahl in the form `tag` needs only
 * the zone: it stays while the server is silent; without a zone it shows „–“ with „Zeitzone unbekannt“ and its days
 * are locked, a Datumsmuster stays operable. The size follows none of it; the panel's second sentences are the
 * Kalender's.
 *
 * @module DateTimeCalendarCollectionWidget/calendarWithoutTime.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { icalWocheTable, WEEK_ID } from '../lib/testing/calendarSource';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';
import { setWebServer } from '../lib/testing/webServer';

import type DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';
import type { mountCalendar as mountCalendarOf } from '../lib/testing/calendarScene';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element | null | undefined): string => {
    if (!element) {
        return '';
    }
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const { datum: DATUM, tag: TAG } = SIMULATED_STELLWERT_IDS.kalender;
const BEFORE = PRUEFMOMENT - 60_000;
const SECOND = 1000;

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** A page just opened: nothing is known of the server yet. */
let mountCalendar: typeof mountCalendarOf;
let widgetType: typeof DateTimeCalendarCollectionWidget;

beforeEach(async () => {
    vi.resetModules();
    ({ mountCalendar } = await import('../lib/testing/calendarScene'));
    ({ default: widgetType } = await import('./DateTimeCalendarCollectionWidget'));
    setDeviceClock();
});

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A Kalender bound to a date in a form, of a type, writable, with more data. */
const bound = (value: unknown, form: 'YYYY-MM-DD' | 'tag', data: Record<string, unknown> = {}): DateTimeScene => {
    const id = form === 'tag' ? TAG : DATUM;
    const type = form === 'tag' ? 'number' : 'string';
    return {
        data: { datum: id, datumObject: { _id: id, type, write: true }, datumForm: form, ...data },
        values: reportedAt(BEFORE, { [id]: value }),
    };
};

/** Midnight of a day in Berlin, as the form `tag` stores it. */
const midnight = (iso: string): number => Date.parse(`${iso}T00:00:00+02:00`);

/** The scene with more data. */
const withData = (scene: DateTimeScene, data: Record<string, unknown>): DateTimeScene => ({
    ...scene,
    data: { ...scene.data, ...data },
});

/** Before the server has answered: the server's clock, unreachable. */
const silentServer = (scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> => {
    setWebServer({ reachable: false });
    return mountCalendar(withData(scene, { zeitquelle: 'server' }));
};

/** In a zone the browser does not know, after the family's wait. */
const unknownZone = async (scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> => {
    const widget = await mountCalendar(withData(scene, { zeitzone: UNKNOWN }));
    await pass(5 * SECOND);
    return widget;
};

const tap = (widget: MountedDateTimeWidget, iso: string): Promise<void> =>
    act(async () => {
        widget.container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click();
        await Promise.resolve();
    });

const headOf = (widget: MountedDateTimeWidget): string | undefined =>
    seenText(widget.container.querySelector('[data-calendar-head]')).replace(/\s/g, ' ');
const monthOf = (widget: MountedDateTimeWidget): string | null | undefined =>
    widget.container.querySelector('[data-month-sheet] [role="grid"]')?.getAttribute('aria-label');
const rowsOf = (widget: MountedDateTimeWidget): string[] =>
    Array.from(widget.container.querySelectorAll('[data-calendar-row]'), row =>
        seenText(row).replace(/\s+/g, ' ').trim(),
    );
const todayMarks = (widget: MountedDateTimeWidget): number =>
    widget.container.querySelectorAll('[data-sheet-day][aria-current="date"]').length;
const heuteButton = (widget: MountedDateTimeWidget): Element | null =>
    widget.container.querySelector('[data-sheet-heute]');
const discs = (widget: MountedDateTimeWidget, tone: string): string[] =>
    Array.from(widget.container.querySelectorAll(`[data-mark="disc"][data-tone="${tone}"]`), disc =>
        disc.closest('[data-sheet-day]')!.getAttribute('data-sheet-day')!,
    );
/** How many days of a month (`YYYY-MM`) are locked: the foreign days of the sheet are inactive anyway. */
const lockedDays = (widget: MountedDateTimeWidget, month: string): number =>
    [...widget.container.querySelectorAll('[data-sheet-day][aria-disabled="true"]')].filter(day =>
        day.getAttribute('data-sheet-day')!.startsWith(month),
    ).length;
const written = (widget: MountedDateTimeWidget): unknown[] => widget.writes.map(({ id, value }) => [id, value]);

/** How the Kalender lays itself out: stage, the cells of the sheet and the head line. */
const layoutOf = (widget: MountedDateTimeWidget): string[] => {
    const style = (selector: string): CSSStyleDeclaration | undefined => {
        const element = widget.container.querySelector<HTMLElement>(selector);
        return element ? getComputedStyle(element) : undefined;
    };
    const cell = style('[role="gridcell"]');
    const knob = style('[data-sheet-day]');
    const head = style('[data-calendar-head]');
    return [
        widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? '',
        `${widget.container.querySelectorAll('[data-sheet-day]').length} days`,
        `cell ${cell?.height}`,
        `knob ${knob?.width} ${knob?.height}`,
        `head ${head?.fontSize} ${head?.lineHeight} ${head?.height}`,
    ];
};

describe.each([
    ['before the server has answered', silentServer],
    ['in a zone the browser does not know', unknownZone],
] as const)('the Kalender %s', (_case, mount) => {
    it('has no Heute mark, an inactive „Heute“ button, the month of the device clock and „–“ as its head', async () => {
        const widget = await mount();
        await pass(5 * SECOND);

        expect(todayMarks(widget)).toBe(0);
        expect(heuteButton(widget)?.getAttribute('aria-disabled')).toBe('true');
        expect(monthOf(widget)).toBe('September 2026');
        expect(headOf(widget)).toBe('–');
    });

    it('shows a tapped day in its head line', async () => {
        const widget = await mount();
        await pass(5 * SECOND);
        await tap(widget, '2026-09-17');

        expect(headOf(widget)).toBe('Donnerstag, 17. September 2026');
    });

    it('opens on the month of a Wahl in a Datumsmuster, shows it in its head and writes a tapped day', async () => {
        const widget = await mount(bound('2026-10-12', 'YYYY-MM-DD'));
        await pass(5 * SECOND);

        expect(monthOf(widget)).toBe('Oktober 2026');
        expect(discs(widget, 'chosen')).toEqual(['2026-10-12']);
        expect(headOf(widget)).toBe('Montag, 12. Oktober 2026');
        await tap(widget, '2026-10-20');

        expect(written(widget)).toEqual([[DATUM, '2026-10-20']]);
    });

    it('locks nothing with „Vergangenheit sperren“', async () => {
        const widget = await mount(bound('2026-09-12', 'YYYY-MM-DD', { vergangenheitSperren: true }));
        await pass(5 * SECOND);

        expect(lockedDays(widget, '2026-09')).toBe(0);
    });

    it('begins the Reichweite at the earliest entry of the list', async () => {
        // A list of seven days whose first entry is on Sunday the 6th.
        const values = reportedStates({ [WEEK_ID]: icalWocheTable({ today: '2026-09-06', zone: 'Europe/Berlin' }) });
        const widget = await mount({ data: { termine: WEEK_ID }, values });
        await pass(5 * SECOND);
        await tap(widget, '2026-09-05');

        expect(rowsOf(widget)).toEqual(['datetime_termine_unbekannt']);
    });
});

describe('a Wahl in the form tag', () => {
    it('stays and can be set while only the server is silent: the zone is known', async () => {
        const widget = await silentServer(bound(midnight('2026-09-20'), 'tag'));
        await pass(5 * SECOND);

        expect(discs(widget, 'chosen')).toEqual(['2026-09-20']);
        expect(headOf(widget)).toBe('Sonntag, 20. September 2026');
        expect(lockedDays(widget, '2026-09')).toBe(0);
        await tap(widget, '2026-09-22');

        expect(written(widget)).toEqual([[TAG, midnight('2026-09-22')]]);
    });

    it('shows „–“ with „Zeitzone unbekannt“ without a zone, and its days are locked', async () => {
        const widget = await unknownZone(bound(midnight('2026-09-20'), 'tag'));

        expect(discs(widget, 'chosen')).toEqual([]);
        expect(headOf(widget)).toBe('– · datetime_stellmeldung_zeitzone_unbekannt');
        expect(lockedDays(widget, '2026-09')).toBe(30);
        await tap(widget, '2026-09-22');

        expect(widget.writes).toEqual([]);
    });

    it('stays empty while a bound zone loads, then „–“ with „Zeitzone unbekannt“', async () => {
        const widget = await mountCalendar({
            ...withData(bound(midnight('2026-09-20'), 'tag'), { zeitzone: '' }),
            stored: { zeitzone: '{0_userdata.0.zone}' },
        });
        expect(discs(widget, 'chosen')).toEqual([]);
        expect(headOf(widget)).toBe('–');

        await pass(5 * SECOND);
        expect(headOf(widget)).toBe('– · datetime_stellmeldung_zeitzone_unbekannt');
    });
});

describe('the size of the Kalender without a time', () => {
    it('stays as it is with a time: unknown zone and server before its answer', async () => {
        const scene = bound(midnight('2026-09-20'), 'tag');
        const known = layoutOf(await mountCalendar(scene));
        document.body.innerHTML = '';

        expect(layoutOf(await unknownZone(scene))).toEqual(known);
        document.body.innerHTML = '';

        const silent = await silentServer(scene);
        await pass(5 * SECOND);
        expect(layoutOf(silent)).toEqual(known);
    });
});

describe('the notes on the zone and the server of the Kalender', () => {
    it('says on an unknown zone that there is no today and what cannot be chosen', async () => {
        const note = panelNote(widgetType, 'zeitzone');
        await mountCalendar({ data: { zeitzone: UNKNOWN }, editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe(`datetime_ausfall_zone_kalender(${UNKNOWN})`);
    });

    it('says while the server has not answered that there is no today, nothing more', async () => {
        setWebServer({ reachable: false });
        const note = panelNote(widgetType, 'zeitquelle');
        await mountCalendar({ data: { zeitquelle: 'server' }, editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit_kalender');
    });
});
