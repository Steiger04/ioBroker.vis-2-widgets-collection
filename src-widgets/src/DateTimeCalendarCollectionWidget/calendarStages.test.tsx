/**
 * The Kalender in every box (spec „Größe und Anordnung“, ADR-0122 Nachtrag „the types one operates“): the open
 * button in the head line while it shows less than is set, the Mini-Dialog with every row, the sheet operable in
 * Einfach, the tile with the day as text, the Stellmeldung in every stage, and the Platzhinweise.
 *
 * @module DateTimeCalendarCollectionWidget/calendarStages.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { icalMonateTable, MONTHS_ID } from '../lib/testing/calendarSource';
import { mountCalendar } from '../lib/testing/calendarScene';
import type { MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';
import { CALENDAR_TEXT_WIDTHS } from '../lib/testing/calendarTextWidths';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const DATUM = SIMULATED_STELLWERT_IDS.kalender.datum;
const TABLE = reportedStates({ [MONTHS_ID]: icalMonateTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });
const LIST = { termine: MONTHS_ID };

/** The box of the scene for a content of a size: the standard Inhaltsabstand (12 px a side) around it. */
const around = (width: number, height: number): { width: number; height: number } => ({
    width: width + 24,
    height: height + 24,
});
/** Room for one of two rows below a sheet with the KW column. */
const ONE_OF_TWO = around(300, 315);

const datum = (value: unknown, write = true): { data: Record<string, unknown>; values: Record<string, unknown> } => ({
    data: { datum: DATUM, datumObject: { _id: DATUM, type: 'string', write }, datumForm: 'YYYY-MM-DD' },
    values: { [`${DATUM}.val`]: value, [`${DATUM}.ts`]: PRUEFMOMENT - 60_000, [`${DATUM}.lc`]: PRUEFMOMENT - 60_000 },
});

const tap = (widget: MountedDateTimeWidget, iso: string): Promise<void> =>
    act(async () => {
        widget.container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click();
        await Promise.resolve();
    });
const click = (element: Element): Promise<void> =>
    act(async () => {
        (element as HTMLElement).click();
        await Promise.resolve();
    });
const rowsIn = (root: ParentNode): string[] =>
    Array.from(root.querySelectorAll('[data-calendar-row]'), row => seenText(row).replace(/\s+/g, ' ').trim());
const openButton = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[data-calendar-open]');
const tileText = (widget: MountedDateTimeWidget): string =>
    Array.from(widget.container.querySelectorAll('[data-calendar-tile-line]'), line => line.textContent)
        .filter(Boolean)
        .join(' ');
const dialog = (): HTMLElement | null => document.body.querySelector('[role="dialog"]');

/** The Mini-Dialog's area: the Kalender's start size less the standard Inhaltsabstand, as it opens. */
installDialogBoxObserver({ box: () => ({ width: 320, height: 420 }) });

beforeEach(() => setDeviceClock());

describe('the dialog of the Kalender', () => {
    it('is not there while everything shows: no open button, no tap surface', async () => {
        const widget = await mountCalendar({ data: { ...LIST, kalenderwocheZeigen: true }, values: TABLE });

        expect(openButton(widget)).toBeNull();
        expect(widget.container.querySelector('[aria-haspopup]')).toBeNull();
        expect(
            widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage'),
        ).toBe('voll');
    });

    it('opens from the button in the head line where rows are left out, and shows every row there', async () => {
        const widget = await mountCalendar({
            data: { ...LIST, kalenderwocheZeigen: true, termineAnzahl: 2 },
            values: TABLE,
            box: ONE_OF_TWO,
        });
        await tap(widget, '2026-09-20');
        expect(rowsIn(widget.container)).toEqual(['datetime_ganztaegig Gartentag']);
        const button = openButton(widget)!;
        expect(button.closest('[data-calendar-head]')).not.toBeNull();
        expect(button.getAttribute('aria-label')).toBe('datetime_kalender_oeffnen');
        expect(widget.container.querySelector('button[aria-haspopup]:not([data-calendar-open])')).toBeNull();

        await click(button);
        expect(rowsIn(dialog()!)).toEqual(['datetime_ganztaegig Gartentag', '16:00 Elternsprechtag']);
    });
});

describe('Einfach', () => {
    it('keeps the sheet operable — a tap writes — and has the open button where it shows less', async () => {
        const scene = datum('2026-09-06');
        const widget = await mountCalendar({
            ...scene,
            data: { ...scene.data, ...LIST, ansicht: 'einfach' },
            values: { ...scene.values, ...TABLE },
        });

        expect(
            widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage'),
        ).toBe('einfach');
        expect(openButton(widget)).not.toBeNull();
        await tap(widget, '2026-09-20');
        expect(widget.writes.map(({ value }) => value)).toEqual(['2026-09-20']);
    });
});

describe('the tile', () => {
    it('shows the day of the Wahl as text — month above, weekday below — and always opens', async () => {
        const widget = await mountCalendar({ ...datum('2026-09-06'), box: { width: 200, height: 150 } });

        expect(widget.container.querySelector('[data-month-sheet]')).toBeNull();
        expect(tileText(widget)).toBe('Sep 6 So');
        expect(widget.container.querySelector('[aria-haspopup]')?.getAttribute('aria-label')).toBe(
            'datetime_kalender_oeffnen',
        );
    });

    it('shows today without a Wahl, and the count of its Termine where it fits', async () => {
        const widget = await mountCalendar({
            ...datum('2026-09-20', false),
            data: { ...datum('2026-09-20', false).data, ...LIST },
            values: { ...datum('2026-09-20', false).values, ...TABLE },
            box: { width: 200, height: 150 },
        });
        const plain = await mountCalendar({ box: { width: 200, height: 150 } });

        expect(tileText(widget)).toBe('Sep 20 So datetime_kalender_termine_other(2)');
        expect(tileText(plain)).toBe('Sep 4 Fr');
    });

    it('lets the count give way first', async () => {
        const scene = datum('2026-09-20');
        const widget = await mountCalendar({
            data: { ...scene.data, ...LIST },
            values: { ...scene.values, ...TABLE },
            box: { width: 200, height: 100 },
        });

        expect(tileText(widget)).toBe('Sep 20 So');
    });

    it('carries the Stellmeldung in the place of the count, else of the weekday', async () => {
        const scene = datum('bald');
        const roomy = await mountCalendar({
            data: { ...scene.data, ...LIST },
            values: { ...scene.values, ...TABLE },
            box: { width: 200, height: 150 },
        });
        const tight = await mountCalendar({
            data: { ...scene.data, ...LIST },
            values: { ...scene.values, ...TABLE },
            box: { width: 200, height: 100 },
        });

        expect(tileText(roomy)).toBe('Sep 4 Fr datetime_stellmeldung_wahl_unlesbar');
        expect(tileText(tight)).toBe('Sep 4 datetime_stellmeldung_wahl_unlesbar');
    });
});

describe('the size', () => {
    const sheetSize = (widget: MountedDateTimeWidget): string => {
        const sheet = widget.container.querySelector<HTMLElement>('[data-month-sheet]')!;
        return `${getComputedStyle(sheet).width} ${getComputedStyle(sheet).height}`;
    };

    it('stays with a Stellmeldung', async () => {
        const readable = await mountCalendar({ ...datum('2026-09-06'), box: ONE_OF_TWO });
        const unreadable = await mountCalendar({ ...datum('bald'), box: ONE_OF_TWO });

        expect(sheetSize(unreadable)).toBe(sheetSize(readable));
    });

    it('stays with the month: six weeks in every month, February 2026 with the week from Sunday too', async () => {
        const widget = await mountCalendar({ system: { firstDayOfWeek: 'sunday' } });
        const before = sheetSize(widget);
        for (let month = 0; month < 7; month++) {
            await click(widget.container.querySelector('[data-sheet-page="back"]')!);
        }

        expect(widget.container.querySelector('[data-month-sheet] [role="grid"]')?.getAttribute('aria-label')).toBe(
            'Februar 2026',
        );
        expect(widget.container.querySelectorAll('[data-sheet-weeks] > [role="row"]')).toHaveLength(6);
        expect(sheetSize(widget)).toBe(before);
    });
});

describe('the Platzhinweise', () => {
    it('name the rows the size leaves out', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'platzTermine');
        await mountCalendar({
            data: { ...LIST, kalenderwocheZeigen: true, termineAnzahl: 2 },
            values: TABLE,
            box: ONE_OF_TWO,
            editMode: true,
        });

        expect(note()).toBe('datetime_platz_groesse(datetime_platz_termine(1|2))');
    });

    it('name the KW column the size leaves out', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
        await mountCalendar({
            data: { kalenderwocheZeigen: true },
            box: around(264, 640),
            textWidths: CALENDAR_TEXT_WIDTHS,
            editMode: true,
        });

        expect(note()).toBe('datetime_platz_groesse(datetime_kalenderwoche)');
    });

    it('name what the Ansicht leaves out', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'platzTermine');
        await mountCalendar({ data: { ...LIST, ansicht: 'einfach' }, values: TABLE, editMode: true });

        expect(note()).toBe('datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_platz_termine(2|3))');
    });

    it('name a date that cannot be written, not one chosen to be only shown', async () => {
        const note = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
        await mountCalendar({ ...datum('2026-09-06', false), editMode: true });
        expect(note()).toBe('datetime_platz_nur_angezeigt(datetime_stellwert_datum)');

        const chosen = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
        const scene = datum('2026-09-06');
        await mountCalendar({ ...scene, data: { ...scene.data, onlyDisplay: true }, editMode: true });
        expect(chosen()).toBeUndefined();
    });

    it.each<[string, unknown, Record<string, unknown>]>([
        ['set', true, {}],
        ['bound, as the text the host hands', 'true', { onlyDisplay: '{0_userdata.0.anzeige}' }],
    ])(
        'name no date that cannot be written while „Nur anzeigen“ is %s (ADR-0143 no. 3)',
        async (_case, onlyDisplay, stored) => {
            const note = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
            const scene = datum('2026-09-06', false);
            await mountCalendar({ ...scene, data: { ...scene.data, onlyDisplay }, stored, editMode: true });

            expect(note()).toBeUndefined();
        },
    );

    it('name everything on the tile', async () => {
        const termine = panelNote(DateTimeCalendarCollectionWidget, 'platzTermine');
        const monat = panelNote(DateTimeCalendarCollectionWidget, 'platzMonat');
        await mountCalendar({
            data: { ...LIST, kalenderwocheZeigen: true },
            values: TABLE,
            box: { width: 200, height: 150 },
            editMode: true,
        });

        expect([monat(), termine()]).toEqual([
            'datetime_platz_groesse(datetime_group_month, datetime_kalenderwoche)',
            'datetime_platz_groesse(datetime_platz_termine(3|3))',
        ]);
    });
});

describe('in the Mini-Dialog', () => {
    /** What a screen reader hears of the live regions: none that lies under `aria-hidden`. */
    const heard = (): string =>
        [...document.querySelectorAll('[aria-live]')]
            .filter(region => !region.closest('[aria-hidden="true"]'))
            .map(region => region.textContent ?? '')
            .join(' | ');

    it('says „Not saved“ where a screen reader hears it: the dialog hides the rest of the page', async () => {
        const widget = await mountCalendar({
            ...datum('2026-09-06'),
            box: { width: 200, height: 150 },
            answers: { [DATUM]: 'rejected' },
        });
        await click(widget.container.querySelector('[aria-haspopup]')!);
        await click(dialog()!.querySelector('[data-sheet-day="2026-09-20"]')!);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(10);
        });

        expect(heard()).toContain('datetime_stellmeldung_nicht_gespeichert');
    });
});

describe('the Blicktag and the Mini-Dialog', () => {
    /** The head line of the widget, as the eye sees it. */
    const headOf = (root: ParentNode): string => seenText(root.querySelector('[data-calendar-head]')!);

    it('returns to today when the Mini-Dialog closes', async () => {
        const widget = await mountCalendar({
            data: { ...LIST, kalenderwocheZeigen: true, termineAnzahl: 2 },
            values: TABLE,
            box: ONE_OF_TWO,
        });
        await click(openButton(widget)!);
        await click(dialog()!.querySelector('[data-sheet-day="2026-09-20"]')!);
        expect(headOf(widget.container)).toMatch(/^\S+ 20\./);

        await act(async () => {
            dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            await vi.advanceTimersByTimeAsync(400);
        });
        expect(dialog()).toBeNull();
        expect(headOf(widget.container)).toMatch(/^\S+ 4\./);
    });
});

describe('the Stellmeldung on the surface', () => {
    it('is not in the description where the tile shows it: never read twice', async () => {
        const widget = await mountCalendar({ ...datum('bald'), box: { width: 200, height: 150 } });
        const surface = widget.container.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!;
        const description = document.getElementById(surface.getAttribute('aria-describedby') ?? '')?.textContent;

        expect(tileText(widget)).toContain('datetime_stellmeldung_wahl_unlesbar');
        expect(description).not.toContain('datetime_stellmeldung_wahl_unlesbar');
    });
});
