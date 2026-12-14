/**
 * The 24-hour ring, rendered from raw data: the day by the clock with noon at the top, the Jetzt-Marke that moves
 * each minute, the four hours, the time and the date in its centre.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ring.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayRing } from '@/testing/dayRingScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { drawnAngleOf } from './drawnAngle';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const markOf = (container: HTMLElement): Element | null => container.querySelector('[data-datetime-now]');

/** The hours as they stand: where (bottom, left, top, right) and what. */
const hoursOf = (container: HTMLElement): Record<string, string> =>
    Object.fromEntries(
        [...container.querySelectorAll<HTMLElement>('[data-datetime-hour]')].map(hour => {
            const { top, bottom, left } = hour.style;
            const side = top === '50%' ? (left ? 'left' : 'right') : bottom ? 'bottom' : 'top';
            return [side, hour.textContent ?? ''];
        }),
    );

const textOf = (container: HTMLElement, part: string): string | undefined =>
    container.querySelector(`[data-datetime-${part}]`)?.textContent ?? undefined;

beforeEach(() => setDeviceClock());

/** Whether each colon of a running clock is lit. */
const colonsOf = (container: HTMLElement): boolean[] =>
    Array.from(
        container.querySelectorAll<HTMLElement>('[data-datetime-clock] [data-datetime-colon]'),
        ({ style }) => style.visibility !== 'hidden',
    );

describe('the colon of the Tagesring', () => {
    it.each(['ring', 'lichtphasen'])('blinks where that is set (`%s`)', async darstellung => {
        const { container } = await mountDayRing({ data: { darstellung, doppelpunktBlinken: true } });
        expect(colonsOf(container)).toEqual([true]);

        pass(500);
        expect(colonsOf(container)).toEqual([false]);
    });
});

describe('a freshly placed Tagesring', () => {
    it('shows the day as a ring, noon at the top: the Jetzt-Marke at 14:05, the time and the date in its centre', async () => {
        const { container } = await mountDayRing();

        expect(container.querySelector('[data-datetime-track]')).not.toBeNull();
        // 2 h 5 min past noon of 24 h, clockwise from the top.
        expect(drawnAngleOf(markOf(container))).toBeCloseTo(31.25, 5);
        expect(textOf(container, 'clock')).toBe('14:05');
        expect(textOf(container, 'date')).toBe('Freitag, 4. September');
    });
});

/**
 * The hours with 12 hours as the browser writes them in a language. What stands between number and AM or PM (a
 * narrow or a plain space) changes with the ICU version of the runtime, so it is read from Intl.
 */
function twelveHours(lang: string): Record<string, string> {
    const between =
        new Intl.DateTimeFormat(lang, { hour: 'numeric', hourCycle: 'h12', timeZone: 'UTC' })
            .formatToParts(0)
            .find(({ type }) => type === 'literal')?.value ?? '';
    return { bottom: `12${between}AM`, left: `6${between}AM`, top: `12${between}PM`, right: `6${between}PM` };
}

describe('the hours of the ring', () => {
    it.each<[string, Record<string, unknown>, string, Record<string, string>]>([
        ['24 hours', { stundenformat: 'h24' }, 'en', { bottom: '00', left: '06', top: '12', right: '18' }],
        ['24 hours by the language', {}, 'de', { bottom: '00', left: '06', top: '12', right: '18' }],
        ['12 hours', { stundenformat: 'h12' }, 'de', twelveHours('de')],
        ['12 hours by the language', {}, 'en', twelveHours('en')],
    ])('stand inside the band, four of them, noon at the top (%s)', async (_case, data, lang, hours) => {
        const { container } = await mountDayRing({ data, lang });

        expect(hoursOf(container)).toEqual(hours);
    });

    it('name AM and PM in the word of the language, where the language puts it', async () => {
        const { container } = await mountDayRing({ data: { stundenformat: 'h12' }, lang: 'zh-cn' });

        expect(hoursOf(container).top).toBe('下午12');
    });
});

describe('the ring on the days the clocks change (EU 2026)', () => {
    it('keeps noon at the top on 29 March and 25 October', async () => {
        for (const noon of ['2026-03-29T10:00:00Z', '2026-10-25T11:00:00Z']) {
            setDeviceClock(Date.parse(noon));
            const { container } = await mountDayRing();

            expect(drawnAngleOf(markOf(container))).toBeCloseTo(0, 5);
            expect(textOf(container, 'clock')).toBe('12:00');
        }
    });

    it('never stands in the hour that is skipped on 29 March: from 1:59 straight to 3:00', async () => {
        setDeviceClock(Date.parse('2026-03-29T00:59:00Z'));
        const { container } = await mountDayRing();

        expect(drawnAngleOf(markOf(container))).toBeCloseTo(209.75, 5);

        pass(60_000);

        expect(drawnAngleOf(markOf(container))).toBeCloseTo(225, 5);
        expect(textOf(container, 'clock')).toBe('03:00');
    });

    it('jumps back once on 25 October: from 2:59 to 2:00', async () => {
        setDeviceClock(Date.parse('2026-10-25T00:59:00Z'));
        const { container } = await mountDayRing();

        expect(drawnAngleOf(markOf(container))).toBeCloseTo(224.75, 5);

        pass(60_000);

        expect(drawnAngleOf(markOf(container))).toBeCloseTo(210, 5);
        expect(textOf(container, 'clock')).toBe('02:00');
    });
});

describe('the ring by its settings', () => {
    it('goes by the clock in the zone of the widget', async () => {
        const { container } = await mountDayRing({ data: { zeitzone: 'America/New_York' } });

        expect(drawnAngleOf(markOf(container))).toBeCloseTo(301.25, 5);
        expect(textOf(container, 'clock')).toBe('08:05');
    });

    it('reads an unknown stored Darstellung as the ring', async () => {
        const { container } = await mountDayRing({ data: { darstellung: 'spirale' } });

        expect(container.querySelector('[data-datetime-ring]')).not.toBeNull();
        expect(markOf(container)).not.toBeNull();
    });

    it('keeps its track and its hours without a time, but no Jetzt-Marke, „––:––“ and the date’s room empty', async () => {
        const { container } = await mountDayRing({ data: { zeitzone: 'Mars/Olympus_Mons' } });

        expect(container.querySelector('[data-datetime-track]')).not.toBeNull();
        expect(Object.keys(hoursOf(container))).toHaveLength(4);
        expect(markOf(container)).toBeNull();
        expect(textOf(container, 'clock')).toBe('––:––');
        expect(container.querySelector<HTMLElement>('[data-datetime-date]')?.style.visibility).toBe('hidden');
    });

    it('leaves out the date when it is switched off', async () => {
        const { container } = await mountDayRing({ data: { datumZeigen: false } });

        expect(container.querySelector('[data-datetime-date]')).toBeNull();
        expect(textOf(container, 'clock')).toBe('14:05');
    });
});
