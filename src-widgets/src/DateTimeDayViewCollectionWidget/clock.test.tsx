/**
 * The time of day in the Tagesblick, rendered from raw data.
 *
 * @module DateTimeDayViewCollectionWidget/clock.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock, setDeviceZone } from '../lib/testing/deviceClock';
import { mountDayView } from '../lib/testing/dayViewScene';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** What the widget shows as its time. */
const timeOf = (container: HTMLElement): string =>
    (container.querySelector('[data-datetime-clock]')?.textContent ?? '').replace(/\s/g, ' ');

describe('the time of day in the Tagesblick', () => {
    it('is the device’s, without seconds, as a placed widget starts', async () => {
        const { container } = await mountDayView();

        expect(timeOf(container)).toBe('14:05');

        pass(60_000);
        expect(timeOf(container)).toBe('14:06');
    });

    it('shows seconds, 12 or 24 hours as set', async () => {
        const { container, update } = await mountDayView({ data: { sekundenZeigen: true } });
        pass(7_000);
        expect(timeOf(container)).toBe('14:05:07');

        await update({ data: { sekundenZeigen: true, stundenformat: 'h12' } });
        expect(timeOf(container)).toBe('2:05:07 PM');

        await update({ data: { stundenformat: 'h24' }, lang: 'en' });
        expect(timeOf(container)).toBe('14:05');

        await update({ data: {} });
        expect(timeOf(container)).toBe('2:05 PM');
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
