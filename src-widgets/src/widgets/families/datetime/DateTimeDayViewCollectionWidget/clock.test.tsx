/**
 * The time of day in the Tagesblick, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/clock.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock, setDeviceZone } from '@/testing/deviceClock';
import { mountDayView } from '@/testing/dayViewScene';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** What the widget shows as its time. */
const timeOf = (container: HTMLElement): string =>
    (container.querySelector('[data-datetime-clock]')?.textContent ?? '').replace(/\s/g, ' ');

/** Whether each colon of a running clock is lit. */
const colonsOf = (container: HTMLElement): boolean[] =>
    Array.from(
        container.querySelectorAll<HTMLElement>('[data-datetime-clock] [data-datetime-colon]'),
        ({ style }) => style.visibility !== 'hidden',
    );

describe('the time of day in the Tagesblick', () => {
    it('blinks its colon only where that is set, in the tempo set', async () => {
        const { container, update } = await mountDayView();
        pass(500);
        expect(colonsOf(container)).toEqual([true]);

        await update({ data: { doppelpunktBlinken: true } });
        expect(colonsOf(container)).toEqual([false]);
        pass(500);
        expect(colonsOf(container)).toEqual([true]);

        await update({ data: { doppelpunktBlinken: true, blinktempo: 'ruhig' } });
        expect(colonsOf(container)).toEqual([false]);
        pass(1000);
        expect(colonsOf(container)).toEqual([true]);
        expect(timeOf(container)).toBe('14:05');

        // Switched off in the dark half it shows again.
        pass(1000);
        expect(colonsOf(container)).toEqual([false]);
        await update({ data: {} });
        expect(colonsOf(container)).toEqual([true]);
    });

    it('is the device’s, without seconds, as a placed widget starts', async () => {
        const { container } = await mountDayView();

        expect(timeOf(container)).toBe('14:05');

        pass(60_000);
        expect(timeOf(container)).toBe('14:06');
    });

    it('shows seconds, 12 or 24 hours as set', async () => {
        const { container, update } = await mountDayView({ data: { sekundenZeigen: true } });
        pass(7_000);
        expect(timeOf(container)).toBe('14:05 07');

        await update({ data: { sekundenZeigen: true, stundenformat: 'h12' } });
        expect(timeOf(container)).toBe('2:05 07 PM');

        await update({ data: { stundenformat: 'h24' }, lang: 'en' });
        expect(timeOf(container)).toBe('14:05');

        await update({ data: {} });
        expect(timeOf(container)).toBe('2:05 PM');
    });

    it('gives every digit a place as wide as the widest of its font, measured anew when the font changes', async () => {
        const font = { digit: 0.5, digitLeft: 0, digitRight: 0, colon: 0.2, period: 1.5 };
        const { container, update } = await mountDayView({ data: { sekundenZeigen: true }, textWidths: font });
        const places = (): string[] =>
            Array.from(
                container.querySelectorAll<HTMLElement>('[data-datetime-digit]'),
                ({ textContent, style }) => `${textContent} ${style.width}`,
            );
        const size = (): number =>
            parseFloat(
                getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement)
                    .fontSize,
            );
        expect(places()).toEqual(['1 0.5em', '4 0.5em', '0 0.5em', '5 0.5em', '0 0.5em', '0 0.5em']);
        const before = size();

        await update({ textWidths: { ...font, digit: 0.8 } });

        expect(new Set(places())).toEqual(new Set(['1 0.8em', '4 0.8em', '0 0.8em', '5 0.8em']));
        expect(size()).toBeLessThan(before);
    });

    it('changes nothing on the page between two minutes', async () => {
        const { container } = await mountDayView();
        const changes = vi.fn();
        const observer = new MutationObserver(changes);
        observer.observe(container, { subtree: true, childList: true, characterData: true, attributes: true });

        pass(59_000);
        await act(() => Promise.resolve());
        expect(changes).not.toHaveBeenCalled();

        pass(1_000);
        await act(() => Promise.resolve());
        expect(changes).toHaveBeenCalled();
        observer.disconnect();
    });

    it('is right within a second after the tablet slept, and after a journey', async () => {
        const { container } = await mountDayView();

        vi.setSystemTime(PRUEFMOMENT + 9 * 3_600_000);
        setDeviceZone('Europe/London');
        pass(1_000);

        expect(timeOf(container)).toBe('22:05');
    });
});

it('puts the hours above the minutes in a narrow high widget, what is beside them below', async () => {
    const data = { sekundenZeigen: true, stundenformat: 'h12' };
    const { container } = await mountDayView({ data, box: { width: 260, height: 700 } });
    pass(7_000);

    expect(timeOf(container)).toBe('205 07 PM');
});
