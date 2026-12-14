/**
 * The Monatsblatt as drawn (ADR-0135, spec „Monatsblatt“): six weeks without a size jump, the ISO week per row, today
 * in the zone of the widget, and every mark of the spec's table by its features — at the widget seam, in a stand-in
 * type of the family.
 *
 * @module widgets/families/datetime/shared/MonthSheet.test
 */
// Before the classes: they extend the host's base class.
import '@/testing/hostWidgetClass';

import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountMonthSheet } from '@/testing/monthSheetScene';

/** The device in Berlin at a moment. */
const at = (iso: string): void => setDeviceClock(Date.parse(iso));

/** The calendar day of an ISO date. */
const day = (iso: string): number => Date.parse(iso) / 86_400_000;

const SUNDAY = { firstDayOfWeek: 'sunday' };
const MONDAY = { firstDayOfWeek: 'monday' };

const gridOf = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[role="grid"]')!;
const rowsOf = (container: HTMLElement): HTMLElement[] =>
    [...gridOf(container).querySelectorAll<HTMLElement>('[role="row"]')].filter(row =>
        row.querySelector('[role="gridcell"]'),
    );
const dayButton = (container: HTMLElement, iso: string): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!;
const cellOf = (container: HTMLElement, iso: string): HTMLElement =>
    dayButton(container, iso).closest<HTMLElement>('[role="gridcell"]')!;
const markOf = (container: HTMLElement, iso: string, mark: string): HTMLElement | null =>
    cellOf(container, iso).querySelector<HTMLElement>(`[data-mark="${mark}"]`);
const firstDayOf = (container: HTMLElement): string | undefined =>
    rowsOf(container)[0].querySelector<HTMLElement>('[data-sheet-day]')?.dataset.sheetDay;
const pageButton = (container: HTMLElement, way: 'back' | 'forward'): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-sheet-page="${way}"]`)!;
const heuteButton = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-sheet-heute]')!;
const click = (element: HTMLElement): void => act(() => element.click());
const style = (element: Element): CSSStyleDeclaration => getComputedStyle(element);
/** The colour of a day's number. */
const numberColour = (container: HTMLElement, iso: string): string => style(markOf(container, iso, 'number')!).color;
/** The card the sheet lies on, as it paints. */
const paperOf = (container: HTMLElement): string =>
    style(container.querySelector('.MuiPaper-root') ?? container).backgroundColor || '#fff';
const sizeOf = (container: HTMLElement): string => {
    const sheet = container.querySelector<HTMLElement>('[data-month-sheet]')!;
    return `${style(sheet).width} × ${style(sheet).height}`;
};

describe('the Monatsblatt, six weeks', () => {
    it('shows six rows of seven days in February 2026 from Sunday, without a size jump paging on', async () => {
        at('2026-02-10T10:00:00Z');
        const { container } = await mountMonthSheet({}, { system: SUNDAY });
        const size = sizeOf(container);

        expect(rowsOf(container)).toHaveLength(6);
        expect(rowsOf(container).every(row => row.querySelectorAll('[role="gridcell"]').length === 7)).toBe(true);
        expect(firstDayOf(container)).toBe('2026-02-01');
        expect(gridOf(container).getAttribute('aria-label')).toBe('Februar 2026');

        click(pageButton(container, 'forward'));
        expect(gridOf(container).getAttribute('aria-label')).toBe('März 2026');
        expect(rowsOf(container)).toHaveLength(6);
        expect(sizeOf(container)).toBe(size);
    });

    it('starts August 2026 on Monday, 27 July, and fills its sixth row', async () => {
        at('2026-08-10T10:00:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(firstDayOf(container)).toBe('2026-07-27');
        expect(rowsOf(container)[5].querySelector<HTMLElement>('[data-sheet-day]')?.dataset.sheetDay).toBe(
            '2026-08-31',
        );
    });

    it('heads the columns with the short weekday from the Wochenbeginn, its full name for a screen reader', async () => {
        at('2026-08-10T10:00:00Z');
        const { container } = await mountMonthSheet({}, { system: SUNDAY });
        const heads = [...container.querySelectorAll<HTMLElement>('[role="columnheader"]')];

        expect(heads.map(head => head.textContent)).toEqual(['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']);
        expect(heads.map(head => head.getAttribute('aria-label'))).toEqual([
            'Sonntag',
            'Montag',
            'Dienstag',
            'Mittwoch',
            'Donnerstag',
            'Freitag',
            'Samstag',
        ]);
    });

    it('numbers each row by the ISO week of its Monday, KW 53 in December 2026, as a row head', async () => {
        at('2026-12-09T10:00:00Z');
        const { container } = await mountMonthSheet({ weekNumbers: true }, { system: MONDAY });
        const weeks = [...container.querySelectorAll<HTMLElement>('[role="rowheader"]')];

        expect(container.querySelector('[role="columnheader"]')?.textContent).toBe('datetime_kw()');
        expect(weeks.map(week => week.textContent)).toEqual(['49', '50', '51', '52', '53', '1']);
        expect(weeks[4].getAttribute('aria-label')).toBe('datetime_vorlesen_kalenderwoche(53)');
    });

    it('has no KW column unless the type asks for it', async () => {
        at('2026-12-09T10:00:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(container.querySelector('[role="rowheader"]')).toBeNull();
        expect(container.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    });
});

describe('the Monatsblatt, today', () => {
    it('marks today in the zone of the widget, not of the device: a ring and a bold number', async () => {
        // 23:30 in Berlin, already 09:30 on Saturday in Auckland.
        at('2026-09-04T21:30:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY, data: { zeitzone: 'Pacific/Auckland' } });

        expect(dayButton(container, '2026-09-05').getAttribute('aria-current')).toBe('date');
        expect(markOf(container, '2026-09-05', 'ring')).not.toBeNull();
        expect(Number(style(markOf(container, '2026-09-05', 'number')!).fontWeight)).toBeGreaterThanOrEqual(600);
        expect(dayButton(container, '2026-09-04').hasAttribute('aria-current')).toBe(false);
        expect(markOf(container, '2026-09-04', 'ring')).toBeNull();
    });

    it('draws the ring as a line, no surface, in the Werttext', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        const ring = style(markOf(container, '2026-09-04', 'ring')!);

        expect(ring.borderStyle).toBe('solid');
        expect(parseFloat(ring.borderWidth)).toBeGreaterThanOrEqual(2);
        expect(ring.borderColor).toBe('currentcolor');
        expect(ring.borderRadius).toBe('50%');
        expect(ring.backgroundColor).toMatch(/^(|transparent|rgba\(0, 0, 0, 0\))$/);
    });

    it('without a known today shows the month of the device clock without a Heute mark', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY, data: { zeitzone: 'Mars/Olympus' } });

        expect(gridOf(container).getAttribute('aria-label')).toBe('September 2026');
        expect(container.querySelector('[aria-current]')).toBeNull();
        expect(container.querySelector('[data-mark="ring"]')).toBeNull();
    });

    it('without a known today opens on the month of the Wahl', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'day', day: day('2026-12-24') } },
            { system: MONDAY, data: { zeitzone: 'Mars/Olympus' } },
        );

        expect(gridOf(container).getAttribute('aria-label')).toBe('Dezember 2026');
    });
});

describe('the Monatsblatt, its head', () => {
    it('has arrows of 44 px at Maßstab 1 and never below 40 px, in the Bedienakzent', async () => {
        at('2026-09-04T12:05:00Z');
        const { container, hand } = await mountMonthSheet({}, { system: MONDAY });

        expect(style(pageButton(container, 'back')).width).toBe('44px');
        expect(style(pageButton(container, 'forward')).height).toBe('44px');
        await hand({ width: 238, height: 263 });
        expect(parseFloat(style(pageButton(container, 'back')).width)).toBeGreaterThanOrEqual(40);
        expect(parseFloat(style(markOf(container, '2026-09-10', 'number')!).fontSize)).toBeGreaterThanOrEqual(11);
    });

    it('keeps the room of „Heute“ on the home month and shows it on another; it leads back', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(heuteButton(container).textContent).toBe('datetime_monatsblatt_heute');
        expect(style(heuteButton(container)).visibility).toBe('hidden');
        const width = style(heuteButton(container)).width;

        click(pageButton(container, 'back'));
        expect(gridOf(container).getAttribute('aria-label')).toBe('August 2026');
        expect(style(heuteButton(container)).visibility).not.toBe('hidden');
        expect(style(heuteButton(container)).width).toBe(width);

        click(heuteButton(container));
        expect(gridOf(container).getAttribute('aria-label')).toBe('September 2026');
    });

    it('leaves „Heute“ inactive without a known today', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY, data: { zeitzone: 'Mars/Olympus' } });

        click(pageButton(container, 'back'));
        expect(style(heuteButton(container)).visibility).not.toBe('hidden');
        expect(heuteButton(container).getAttribute('aria-disabled')).toBe('true');
        click(heuteButton(container));
        expect(gridOf(container).getAttribute('aria-label')).toBe('August 2026');
    });
});

describe('the Monatsblatt, its marks', () => {
    it('shows foreign days quiet and inactive: tick tone, aria-disabled, no tab stop, no tap', async () => {
        at('2026-09-04T12:05:00Z');
        const onDay = vi.fn();
        const { container } = await mountMonthSheet({ onDay }, { system: MONDAY });
        const foreign = dayButton(container, '2026-08-31');

        expect(foreign.getAttribute('aria-disabled')).toBe('true');
        expect(foreign.tabIndex).toBe(-1);
        click(foreign);
        expect(onDay).not.toHaveBeenCalled();
        expect(contrastOrThrow(numberColour(container, '2026-08-31'), paperOf(container))).toBeGreaterThanOrEqual(3);
        click(dayButton(container, '2026-09-10'));
        expect(onDay).toHaveBeenCalledWith(day('2026-09-10'));
    });

    it('draws the chosen day as a disc in the Bedienakzent, its number black or white, the stronger', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'day', day: day('2026-09-10') } },
            { system: MONDAY },
        );
        const disc = style(markOf(container, '2026-09-10', 'disc')!);
        const number = numberColour(container, '2026-09-10');

        expect(markOf(container, '2026-09-10', 'disc')?.dataset.tone).toBe('chosen');
        expect(disc.borderRadius).toBe('50%');
        expect(contrastOrThrow(disc.backgroundColor, paperOf(container))).toBeGreaterThanOrEqual(3);
        expect(['#000', '#fff', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)']).toContain(number);
        const other = number.includes('255') || number === '#fff' ? '#000' : '#fff';
        expect(contrastOrThrow(number, disc.backgroundColor)).toBeGreaterThanOrEqual(
            contrastOrThrow(other, disc.backgroundColor),
        );
        expect(cellOf(container, '2026-09-10').getAttribute('aria-selected')).toBe('true');
        expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    });

    it('lays the Heute ring outside the disc where today is chosen', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'day', day: day('2026-09-04') } },
            { system: MONDAY },
        );

        expect(markOf(container, '2026-09-04', 'disc')?.dataset.tone).toBe('chosen');
        expect(parseFloat(style(markOf(container, '2026-09-04', 'ring')!).width)).toBeGreaterThan(
            parseFloat(style(markOf(container, '2026-09-04', 'disc')!).width),
        );
    });

    it('draws the viewed day as a disc in the tint of the Bedienakzent, never on today or the Wahl', async () => {
        at('2026-09-04T12:05:00Z');
        const { container, hand } = await mountMonthSheet(
            { selection: { kind: 'day', day: day('2026-09-10') }, viewed: day('2026-09-15') },
            { system: MONDAY },
        );
        const tint = style(markOf(container, '2026-09-15', 'disc')!).backgroundColor;

        expect(markOf(container, '2026-09-15', 'disc')?.dataset.tone).toBe('viewed');
        expect(tint).not.toBe(style(markOf(container, '2026-09-10', 'disc')!).backgroundColor);
        expect(contrastOrThrow(numberColour(container, '2026-09-15'), tint)).toBeGreaterThanOrEqual(4.5);
        expect(cellOf(container, '2026-09-15').hasAttribute('aria-selected')).toBe(false);

        await hand({ viewed: day('2026-09-04') });
        expect(markOf(container, '2026-09-04', 'disc')?.dataset.tone).toBe('none');
        await hand({ viewed: day('2026-09-10') });
        expect(markOf(container, '2026-09-10', 'disc')?.dataset.tone).toBe('chosen');
    });

    it('fills no day without a Wahl', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(container.querySelector('[data-tone="chosen"], [data-tone="viewed"]')).toBeNull();
    });

    it('lays the band of a range through the cells: round at both ends, straight at the edges of a row', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'range', from: day('2026-09-09'), to: day('2026-09-16') } },
            { system: MONDAY },
        );
        const band = (iso: string): CSSStyleDeclaration => style(markOf(container, iso, 'band')!);

        // Both ends a disc; the band starts and ends under it, in the middle of the cell.
        expect(markOf(container, '2026-09-09', 'disc')?.dataset.tone).toBe('chosen');
        expect(markOf(container, '2026-09-16', 'disc')?.dataset.tone).toBe('chosen');
        expect([band('2026-09-09').left, band('2026-09-09').right]).toEqual(['50%', '0px']);
        expect([band('2026-09-16').left, band('2026-09-16').right]).toEqual(['0px', '50%']);
        // Sunday 13th ends a row, Monday 14th starts one: the band runs to the cell's edge, straight.
        for (const iso of ['2026-09-13', '2026-09-14']) {
            expect([band(iso).left, band(iso).right, band(iso).borderRadius]).toEqual(['0px', '0px', '0px']);
        }
        expect(band('2026-09-12').backgroundColor).toBe(band('2026-09-14').backgroundColor);
        expect(
            contrastOrThrow(numberColour(container, '2026-09-11'), band('2026-09-11').backgroundColor),
        ).toBeGreaterThanOrEqual(4.5);
        expect(markOf(container, '2026-09-08', 'band')).toBeNull();
        expect(markOf(container, '2026-09-17', 'band')).toBeNull();
        expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(8);
    });

    it('runs the band on through foreign days', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'range', from: day('2026-08-20'), to: day('2026-09-02') } },
            { system: MONDAY },
        );

        expect(markOf(container, '2026-08-31', 'band')).not.toBeNull();
        expect(style(markOf(container, '2026-08-31', 'band')!).left).toBe('0px');
    });

    it('shows only the beginning disc while the end is open', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { selection: { kind: 'range', from: day('2026-09-09') } },
            { system: MONDAY },
        );

        expect(markOf(container, '2026-09-09', 'disc')?.dataset.tone).toBe('chosen');
        expect(container.querySelector('[data-mark="band"]')).toBeNull();
    });

    it('labels weekends and Feiertage in the Neutralstufe, a Feiertag like a Sunday, no tone of its own', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            { dayInfo: d => (d === day('2026-09-09') ? { holiday: 'Testtag' } : undefined) },
            { system: MONDAY },
        );
        const sunday = numberColour(container, '2026-09-13');

        expect(numberColour(container, '2026-09-12')).toBe(sunday);
        expect(numberColour(container, '2026-09-09')).toBe(sunday);
        expect(numberColour(container, '2026-09-10')).not.toBe(sunday);
        expect(contrastOrThrow(sunday, paperOf(container))).toBeGreaterThanOrEqual(4.5);
    });

    it('reserves the row of the Terminmarke on every day and draws the bar in the Werttext where there are Termine', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet(
            {
                dayInfo: d => (d === day('2026-09-10') || d === day('2026-09-15') ? { termin: true } : undefined),
                selection: { kind: 'day', day: day('2026-09-15') },
            },
            { system: MONDAY },
        );
        const bar = (iso: string): CSSStyleDeclaration => style(markOf(container, iso, 'termin')!);

        expect(bar('2026-09-10').visibility).not.toBe('hidden');
        expect(bar('2026-09-11').visibility).toBe('hidden');
        expect(markOf(container, '2026-08-31', 'termin')).not.toBeNull();
        expect(bar('2026-09-10').backgroundColor).toBe('currentcolor');
        expect(parseFloat(bar('2026-09-10').width)).toBeGreaterThan(parseFloat(bar('2026-09-10').height));
        // On the disc it takes the disc's number, so it stays visible.
        expect(bar('2026-09-15').backgroundColor).toBe(numberColour(container, '2026-09-15'));
    });

    it('shows a locked day like a foreign one', async () => {
        at('2026-09-04T12:05:00Z');
        const onDay = vi.fn();
        const { container } = await mountMonthSheet(
            { onDay, dayInfo: d => (d === day('2026-09-10') ? { locked: true } : undefined) },
            { system: MONDAY },
        );

        expect(numberColour(container, '2026-09-10')).toBe(numberColour(container, '2026-08-31'));
        expect(dayButton(container, '2026-09-10').getAttribute('aria-disabled')).toBe('true');
        click(dayButton(container, '2026-09-10'));
        expect(onDay).not.toHaveBeenCalled();
    });

    it('lays the hover of the Erhöhte Fläche on a day only for a fine pointer', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        const button = dayButton(container, '2026-09-10');
        const hoverRules = [...document.styleSheets]
            .flatMap(sheet => [...sheet.cssRules])
            .filter(
                (rule): rule is CSSMediaRule =>
                    'media' in rule && /pointer: ?fine/.test((rule as CSSMediaRule).media.mediaText),
            )
            .flatMap(rule => [...rule.cssRules] as CSSStyleRule[])
            .filter(
                rule => rule.selectorText.includes(':hover') && button.matches(rule.selectorText.split(':hover')[0]),
            );

        expect(hoverRules.length).toBeGreaterThan(0);
        expect(hoverRules.some(rule => rule.cssText.includes('background'))).toBe(true);
    });

    it('opens no picker surface: nothing of MUI X is drawn', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(
            document.querySelector('[class*="MuiPickers"], [class*="MuiDateCalendar"], [class*="MuiDayCalendar"]'),
        ).toBeNull();
        expect(container.querySelector('[data-month-sheet]')).not.toBeNull();
    });
});

describe('the family and MUI X', () => {
    it('never imports the date pickers', () => {
        const sources = {
            ...import.meta.glob('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
            ...import.meta.glob('../DateTime*/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
        } as Record<string, string>;

        expect(Object.keys(sources).length).toBeGreaterThan(50);
        expect(
            Object.entries(sources)
                .filter(([, text]) => text.includes('@mui/x-date-pickers'))
                .map(([file]) => file),
        ).toEqual([]);
    });
});
