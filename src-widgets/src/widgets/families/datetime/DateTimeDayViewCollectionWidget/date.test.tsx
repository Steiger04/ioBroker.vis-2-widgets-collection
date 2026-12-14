/**
 * The date in the Tagesblick, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/date.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';

beforeEach(() => setDeviceClock());

const DAY = 86_400_000;

const lineOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-date]');

/** What the widget shows as its date; nothing while it is hidden. */
const dateOf = (container: HTMLElement): string | undefined => {
    const line = lineOf(container);
    return line?.style.visibility === 'hidden' ? '' : line?.textContent.replace(/\s/g, ' ');
};

describe('the date in the Tagesblick', () => {
    it('is the day with its calendar week, as a placed widget starts', async () => {
        const { container, update } = await mountDayView();
        expect(dateOf(container)).toBe('Freitag, 4. September datetime_kw(36)');

        await update({ lang: 'en' });
        expect(dateOf(container)).toBe('Friday, September 4 datetime_kw(36)');

        act(() => void vi.advanceTimersByTime(10 * 3_600_000));
        expect(dateOf(container)).toBe('Saturday, September 5 datetime_kw(36)');
    });

    it.each<[DayViewScene, string | undefined]>([
        [{ data: { datumsformat: 'langJahr' } }, 'Freitag, 4. September 2026 datetime_kw(36)'],
        [{ data: { datumsformat: 'muster', datumsmuster: 'DD-MMM' } }, '04-Sept datetime_kw(36)'],
        // The pattern counts only with its format.
        [{ data: { datumsformat: 'kurz', datumsmuster: 'DD-MMM' } }, 'Fr., 4. Sept. datetime_kw(36)'],
        [{ data: { datumsformat: 'system' }, dateFormat: 'MM/DD/YYYY' }, '09/04/2026 datetime_kw(36)'],
        [{ data: { datumsformat: 'system' } }, '04.09.2026 datetime_kw(36)'],
        [{ data: { datumsformat: 'DD.MM.' } }, 'Freitag, 4. September datetime_kw(36)'],
        [{ data: { datumsformat: 'muster', datumsmuster: 7 } }, '04.09.2026 datetime_kw(36)'],
        [{ data: { kalenderwocheZeigen: false } }, 'Freitag, 4. September'],
        [{ data: { datumZeigen: false } }, undefined],
        // A checkbox that holds no boolean reads as its default.
        [{ data: { datumZeigen: '', kalenderwocheZeigen: '' } }, 'Freitag, 4. September datetime_kw(36)'],
        [{ data: { zeitzone: 'Pacific/Kiritimati' } }, 'Samstag, 5. September datetime_kw(36)'],
    ])('with %o reads „%s“', async (scene, text) => {
        expect(dateOf((await mountDayView(scene)).container)).toBe(text);
    });

    it('counts the first of January to the week before it', async () => {
        setDeviceClock(Date.parse('2027-01-01T12:00:00Z'));
        expect(dateOf((await mountDayView()).container)).toBe('Freitag, 1. Januar datetime_kw(53)');
    });

    it('stays empty in its room without a time', async () => {
        const { container } = await mountDayView({ data: { zeitzone: 'nowhere' } });
        expect(dateOf(container)).toBe('');

        act(() => void vi.advanceTimersByTime(5000));
        expect(dateOf(container)).toBe('');
    });

    it.each([
        [340, 'lang'],
        [250, 'short'],
    ])('keeps its form and its size on every day (%i px wide: %s)', async (width, form) => {
        const { container } = await mountDayView({
            data: { inhaltsabstand: 0 },
            box: { width, height: 400 },
            textWidths: { digit: 0.5, colon: 0.2, date: 20, dateShort: 12, week: 2 },
        });
        const seen = new Set<string>();
        // A step that meets every weekday and every month.
        for (let day = 0; day < 365; day += 13) {
            seen.add(
                [
                    /^(Mo|Di|Mi|Do|Fr|Sa|So)\., /.test(dateOf(container) ?? '') ? 'short' : 'lang',
                    getComputedStyle(lineOf(container) as HTMLElement).fontSize,
                ].join(),
            );
            act(() => void vi.setSystemTime(Date.now() + 13 * DAY));
            act(() => void vi.advanceTimersByTime(1000));
        }

        expect([...seen]).toEqual([expect.stringMatching(new RegExp(`^${form},\\d`))]);
    });
});
