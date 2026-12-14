/**
 * The Monatsblatt operated and read aloud (ADR-0135 no. 6, ADR-0143 no. 7 and 8, spec „Monatsblatt“ and „Was ein
 * Vorleseprogramm bekommt“): the keyboard after the WAI-ARIA date grid, the swipe of a finger or pen, the way back to
 * the home month, the slide, and what a screen reader hears — at the widget seam, with the fake clock.
 *
 * @module widgets/families/datetime/shared/MonthSheet.operation.test
 */
// Before the classes: they extend the host's base class.
import '@/testing/hostWidgetClass';

import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import { mountMonthSheet } from '@/testing/monthSheetScene';
import { mockReducedMotion } from '@/testing/reducedMotion';

const MINUTE = 60_000;
const MONDAY = { firstDayOfWeek: 'monday' };

/** The device in Berlin at a moment. */
const at = (iso: string): void => setDeviceClock(Date.parse(iso));
/** The calendar day of an ISO date. */
const day = (iso: string): number => Date.parse(iso) / 86_400_000;

const titleOf = (container: HTMLElement): string | null =>
    container.querySelector('[role="grid"]')!.getAttribute('aria-label');
const dayButton = (container: HTMLElement, iso: string): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!;
const pageButton = (container: HTMLElement, way: 'back' | 'forward'): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-sheet-page="${way}"]`)!;
const heuteButton = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-sheet-heute]')!;
/** The days that are a tab stop. */
const tabStops = (container: HTMLElement): (string | undefined)[] =>
    [...container.querySelectorAll<HTMLElement>('[role="grid"] [tabindex="0"]')].map(button => button.dataset.sheetDay);
/** The day that holds the focus. */
const focusedDay = (): string | undefined => (document.activeElement as HTMLElement | null)?.dataset.sheetDay;
const click = (element: HTMLElement): void => act(() => element.click());
const press = (key: string, shiftKey = false): void =>
    act(() => {
        document.activeElement!.dispatchEvent(
            new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
        );
    });
const focus = (element: HTMLElement): void => act(() => element.focus());
const pass = (ms: number): void =>
    act(() => {
        vi.advanceTimersByTime(ms);
    });
/** A swipe over the grid from one x to another. */
function swipe(container: HTMLElement, pointerType: string, from: number, to: number, dy = 0): void {
    const grid = container.querySelector<HTMLElement>('[role="grid"]')!;
    const target = grid.querySelectorAll<HTMLElement>('[data-sheet-day]')[17];
    act(() => {
        target.dispatchEvent(
            new PointerEvent('pointerdown', { pointerType, clientX: from, clientY: 100, bubbles: true, pointerId: 1 }),
        );
        grid.dispatchEvent(
            new PointerEvent('pointerup', { pointerType, clientX: to, clientY: 100 + dy, bubbles: true, pointerId: 1 }),
        );
    });
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('the Monatsblatt, keyboard after APG', () => {
    it('goes „Heute“, the arrows, as they stand, then the grid as one tab stop', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        const order = [...container.querySelectorAll<HTMLElement>('button')]
            .filter(button => button.tabIndex >= 0)
            .map(
                button =>
                    button.dataset.sheetPage ?? (button.dataset.sheetHeute === '' ? 'heute' : button.dataset.sheetDay),
            );

        expect(order).toEqual(['heute', 'back', 'forward', '2026-09-04']);
    });

    it('puts the tab stop on the Wahl, else today, else the 1st', async () => {
        at('2026-09-04T12:05:00Z');
        const { container, hand } = await mountMonthSheet(
            { selection: { kind: 'day', day: day('2026-09-20') } },
            { system: MONDAY },
        );
        expect(tabStops(container)).toEqual(['2026-09-20']);

        await hand({ selection: { kind: 'none' } });
        expect(tabStops(container)).toEqual(['2026-09-04']);

        click(pageButton(container, 'forward'));
        expect(tabStops(container)).toEqual(['2026-10-01']);
    });

    it('moves a day and a week with the arrows, and on over the edge of the month, the focus staying in the grid', async () => {
        at('2026-09-04T12:05:00Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged }, { system: MONDAY });
        focus(dayButton(container, '2026-09-04'));

        press('ArrowRight');
        expect(focusedDay()).toBe('2026-09-05');
        press('ArrowDown');
        expect(focusedDay()).toBe('2026-09-12');
        press('ArrowLeft');
        press('ArrowUp');
        expect(focusedDay()).toBe('2026-09-04');
        expect(tabStops(container)).toEqual(['2026-09-04']);

        press('ArrowDown');
        press('ArrowDown');
        press('ArrowDown');
        press('ArrowDown');
        expect(focusedDay()).toBe('2026-10-02');
        expect(titleOf(container)).toBe('Oktober 2026');
        expect(onPaged).toHaveBeenLastCalledWith('Oktober 2026');
        press('ArrowLeft');
        press('ArrowLeft');
        expect(focusedDay()).toBe('2026-09-30');
        expect(titleOf(container)).toBe('September 2026');
    });

    it('goes to the start and end of the week with Home and End', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        focus(dayButton(container, '2026-09-09'));

        press('Home');
        expect(focusedDay()).toBe('2026-09-07');
        press('End');
        expect(focusedDay()).toBe('2026-09-13');
    });

    it('pages a month with PageUp and PageDown, a year with Shift, keeping the day where the month has it', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        focus(dayButton(container, '2026-09-04'));
        press('End');
        press('ArrowDown');
        press('ArrowDown');
        press('ArrowDown');
        expect(focusedDay()).toBe('2026-09-27');

        press('PageDown');
        expect(focusedDay()).toBe('2026-10-27');
        press('PageUp');
        press('PageUp');
        expect(focusedDay()).toBe('2026-08-27');
        press('PageDown', true);
        expect(focusedDay()).toBe('2027-08-27');
        expect(titleOf(container)).toBe('August 2027');
        press('PageUp', true);
        expect(titleOf(container)).toBe('August 2026');
    });

    it('keeps the day within a shorter month: 31 January pages to 28 February', async () => {
        at('2026-01-31T12:00:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        focus(dayButton(container, '2026-01-31'));

        press('PageDown');
        expect(focusedDay()).toBe('2026-02-28');
    });

    it('chooses with Enter and Space as a tap does, never a locked day', async () => {
        at('2026-09-04T12:05:00Z');
        const onDay = vi.fn();
        const { container } = await mountMonthSheet(
            { onDay, dayInfo: d => (d === day('2026-09-06') ? { locked: true } : undefined) },
            { system: MONDAY },
        );
        focus(dayButton(container, '2026-09-04'));

        press('Enter');
        press('ArrowRight');
        press(' ');
        expect(onDay.mock.calls).toEqual([[day('2026-09-04')], [day('2026-09-05')]]);
        press('ArrowRight');
        press('Enter');
        expect(focusedDay()).toBe('2026-09-06');
        expect(onDay).toHaveBeenCalledTimes(2);
    });
});

describe('the Monatsblatt, swiping', () => {
    it('pages with a horizontal swipe of a finger or a pen', async () => {
        at('2026-09-04T12:05:00Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged }, { system: MONDAY });

        swipe(container, 'touch', 200, 100);
        expect(titleOf(container)).toBe('Oktober 2026');
        swipe(container, 'pen', 100, 200);
        expect(titleOf(container)).toBe('September 2026');
        expect(onPaged.mock.calls).toEqual([['Oktober 2026'], ['September 2026']]);
    });

    it('does not page with the mouse, a short move or a vertical one', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        swipe(container, 'mouse', 200, 50);
        swipe(container, 'touch', 200, 190);
        swipe(container, 'touch', 200, 120, 160);
        expect(titleOf(container)).toBe('September 2026');
    });

    it('leaves vertical scrolling to the page', async () => {
        at('2026-09-04T12:05:00Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        expect(getComputedStyle(container.querySelector('[role="grid"]')!).touchAction).toBe('pan-y');
    });
});

describe('the Monatsblatt, back to its home month', () => {
    it('comes back silently two to three minutes after the last input, at the change of a minute', async () => {
        at('2026-09-04T12:05:30Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged }, { system: MONDAY });
        click(pageButton(container, 'forward'));
        click(pageButton(container, 'forward'));
        expect(onPaged).toHaveBeenCalledTimes(2);

        pass(2 * MINUTE - 1000);
        expect(titleOf(container)).toBe('November 2026');
        pass(MINUTE);
        expect(titleOf(container)).toBe('September 2026');
        expect(onPaged).toHaveBeenCalledTimes(2);
    });

    it('counts the two minutes from the last input on the sheet', async () => {
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        click(pageButton(container, 'back'));
        pass(90_000);
        focus(dayButton(container, '2026-08-10'));
        press('ArrowRight');

        pass(90_000);
        expect(titleOf(container)).toBe('August 2026');
        pass(2 * MINUTE);
        expect(titleOf(container)).toBe('September 2026');
    });

    it('counts a tap without a pointer as input, as a screen reader activates a day', async () => {
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        click(pageButton(container, 'back'));
        pass(90_000);
        click(dayButton(container, '2026-08-10'));

        pass(90_000);
        expect(titleOf(container)).toBe('August 2026');
        pass(2 * MINUTE);
        expect(titleOf(container)).toBe('September 2026');
    });

    it('comes back when the type says so, as when its Mini-Dialog closes', async () => {
        at('2026-09-04T12:05:30Z');
        const onPaged = vi.fn();
        const { container, hand } = await mountMonthSheet({ onPaged, backHome: 0 }, { system: MONDAY });
        click(pageButton(container, 'back'));

        await hand({ backHome: 1 });
        expect(titleOf(container)).toBe('September 2026');
        expect(onPaged).toHaveBeenCalledTimes(1);
    });

    it('comes back also from its home month while the type holds something, counted from the hold, and says so', async () => {
        at('2026-09-04T12:05:30Z');
        const onBack = vi.fn();
        const { hand } = await mountMonthSheet({ onBack }, { system: MONDAY });
        pass(5 * MINUTE);
        expect(onBack).not.toHaveBeenCalled();

        await hand({ held: true });
        pass(2 * MINUTE - 1000);
        expect(onBack).not.toHaveBeenCalled();
        pass(MINUTE);
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('says when it comes back on the type’s word, and tells every month it shows', async () => {
        at('2026-09-04T12:05:30Z');
        const onBack = vi.fn();
        const onMonth = vi.fn();
        const { container, hand } = await mountMonthSheet({ onBack, onMonth, backHome: 0 }, { system: MONDAY });
        click(pageButton(container, 'forward'));

        await hand({ backHome: 1 });
        expect(onBack).toHaveBeenCalledTimes(1);
        // September 2026, October, September again: a month as year * 12 + month.
        expect(onMonth.mock.calls.map(([month]) => month)).toEqual([2026 * 12 + 8, 2026 * 12 + 9, 2026 * 12 + 8]);
    });

    it("follows today over the change of the month and of the year while it shows today's month", async () => {
        at('2026-09-30T21:59:30Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged }, { system: MONDAY });
        expect(titleOf(container)).toBe('September 2026');

        pass(MINUTE);
        expect(titleOf(container)).toBe('Oktober 2026');
        expect(dayButton(container, '2026-10-01').getAttribute('aria-current')).toBe('date');
        expect(onPaged).not.toHaveBeenCalled();

        act(() => {
            vi.setSystemTime(Date.parse('2026-12-31T22:59:30Z'));
        });
        pass(MINUTE);
        expect(titleOf(container)).toBe('Januar 2027');
        expect(dayButton(container, '2027-01-01').getAttribute('aria-current')).toBe('date');
    });

    it('comes back to the month the type names, and „Heute“ leads to today and from there back to it', async () => {
        at('2026-09-04T12:05:30Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged, home: day('2027-02-10') }, { system: MONDAY });
        expect(titleOf(container)).toBe('Februar 2027');
        expect(getComputedStyle(heuteButton(container)).visibility).toBe('hidden');

        click(pageButton(container, 'forward'));
        click(heuteButton(container));
        expect(titleOf(container)).toBe('September 2026');
        click(heuteButton(container));
        expect(titleOf(container)).toBe('Februar 2027');

        click(pageButton(container, 'back'));
        pass(3 * MINUTE);
        expect(titleOf(container)).toBe('Februar 2027');
    });
});

describe('the Monatsblatt, its slide', () => {
    /** The rows that slide. */
    const weeksOf = (container: HTMLElement): HTMLElement =>
        container.querySelector<HTMLElement>('[role="grid"] [data-sheet-weeks]')!;

    it('slides briefly when paged, within the short duration of the theme', async () => {
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });
        expect(getComputedStyle(weeksOf(container)).animationName || 'none').toBe('none');

        click(pageButton(container, 'forward'));
        const animation = getComputedStyle(weeksOf(container)).animation;
        const ms = Number(/(\d+)ms/.exec(animation)?.[1]);
        expect(ms).toBeGreaterThan(0);
        expect(ms).toBeLessThanOrEqual(250);
    });

    it('does not slide under reduced motion', async () => {
        mockReducedMotion(true);
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({}, { system: MONDAY });

        click(pageButton(container, 'forward'));
        expect(getComputedStyle(weeksOf(container)).animation || 'none').toMatch(/^none/);
    });
});

describe('the Monatsblatt, read aloud', () => {
    const info = (d: number): { holiday: string; words: string[] } | undefined =>
        d === day('2026-09-04') ? { holiday: 'Testtag', words: ['2 Termine'] } : undefined;

    it('names each day by its full date, then today, the Feiertag and the words of the type, in German', async () => {
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({ dayInfo: info }, { system: MONDAY });

        expect(dayButton(container, '2026-09-04').getAttribute('aria-label')).toBe(
            'Freitag, 4. September 2026, datetime_monatsblatt_heute_zusatz, Testtag, 2 Termine',
        );
        expect(dayButton(container, '2026-09-05').getAttribute('aria-label')).toBe('Samstag, 5. September 2026');
    });

    it('reads the same in English, the arrows and „Heute“ named', async () => {
        speak('en');
        at('2026-09-04T12:05:30Z');
        const { container } = await mountMonthSheet({ dayInfo: info }, { system: MONDAY, lang: 'en' });

        expect(dayButton(container, '2026-09-04').getAttribute('aria-label')).toBe(
            'Friday, September 4, 2026, today, Testtag, 2 Termine',
        );
        expect(titleOf(container)).toBe('September 2026');
        expect(pageButton(container, 'back').getAttribute('aria-label')).toBe('Previous month');
        expect(pageButton(container, 'forward').getAttribute('aria-label')).toBe('Next month');
        expect(heuteButton(container).textContent).toBe('Today');
        expect(container.querySelector('[role="columnheader"]')?.getAttribute('aria-label')).toBe('Monday');
    });

    it('tells the type the new month only after own paging, never on the way back', async () => {
        at('2026-09-04T12:05:30Z');
        const onPaged = vi.fn();
        const { container } = await mountMonthSheet({ onPaged }, { system: MONDAY });

        click(pageButton(container, 'back'));
        click(heuteButton(container));
        expect(onPaged.mock.calls).toEqual([['August 2026'], ['September 2026']]);
        click(pageButton(container, 'back'));
        pass(3 * MINUTE);
        expect(onPaged).toHaveBeenCalledTimes(3);
    });
});
