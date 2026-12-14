/**
 * The zone of the Tagesblick, and what stands there while it has no time, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/zone.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayView } from '@/testing/dayViewScene';
import { setDeviceClock } from '@/testing/deviceClock';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const clockOf = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-datetime-clock]') as HTMLElement;

/** What one sees as the time: nothing while its place is empty. */
const timeOf = (container: HTMLElement): string => {
    const clock = clockOf(container);
    return clock.style.visibility === 'hidden' ? '' : clock.textContent.replace(/\s+/g, ' ').trim();
};

describe('the zone of the Tagesblick', () => {
    it('is the chosen one', async () => {
        const { container, update } = await mountDayView({ data: { zeitzone: 'Asia/Tokyo' } });
        expect(timeOf(container)).toBe('21:05');

        await update({ data: { zeitzone: 'UTC' } });
        expect(timeOf(container)).toBe('12:05');

        await update({ data: { zeitzone: '' } });
        expect(timeOf(container)).toBe('14:05');

        await update({ data: {} });
        expect(timeOf(container)).toBe('14:05');
    });

    it.each([
        ['back', '2026-11-01T05:59:00Z', ['01:59', '01:00']],
        ['forward', '2026-03-08T06:59:00Z', ['01:59', '03:00']],
    ])('puts its clocks %s when it does, not when the device does', async (_case, before, times) => {
        setDeviceClock(Date.parse(before));
        const { container } = await mountDayView({ data: { zeitzone: 'America/New_York' } });
        const seen = [timeOf(container)];
        pass(60_000);

        expect([...seen, timeOf(container)]).toEqual(times);
    });

    it.each([
        ['the browser does not know', { data: { zeitzone: 'Europe/Berln' } }],
        ['bound to an empty text', { data: { zeitzone: '' }, stored: { zeitzone: '{zone.val}' } }],
        // What the host makes of a binding without a value.
        ['bound to nothing yet', { data: { zeitzone: 'undefined' }, stored: { zeitzone: '{zone.val}' } }],
        ['bound to what does not exist', { data: { zeitzone: 'null' }, stored: { zeitzone: '{zone.val}' } }],
    ])('never becomes the device’s when it is %s', async (_case, scene) => {
        const { container } = await mountDayView(scene);
        const seen = new Set([timeOf(container)]);
        for (let second = 0; second < 90; second++) {
            pass(1000);
            seen.add(timeOf(container));
        }

        expect([...seen]).toEqual(['', '––:––']);
    });

    it('may take 5 seconds to arrive, and nothing flashes up until then', async () => {
        const stored = { zeitzone: '{zone.val}' };
        const { container, update } = await mountDayView({ data: { zeitzone: 'undefined' }, stored });
        pass(4999);
        expect(timeOf(container)).toBe('');

        await update({ data: { zeitzone: 'Asia/Tokyo' } });
        expect(timeOf(container)).toBe('21:05');

        await update({ data: { zeitzone: 'null' } });
        expect(timeOf(container)).toBe('');
        pass(5000);
        expect(timeOf(container)).toBe('––:––');

        await update({ data: { zeitzone: 'Asia/Tokyo' } });
        expect(timeOf(container)).toBe('21:05');
    });

    it.each([{}, { sekundenZeigen: true, stundenformat: 'h12' }])(
        'keeps every place of the time while there is none (%o)',
        async settings => {
            /** The places with their sizes, whatever stands in them. */
            const placesOf = (container: HTMLElement): string[] =>
                Array.from(clockOf(container).querySelectorAll('*'), element => {
                    const { fontSize, width } = getComputedStyle(element);
                    return [element.tagName, element.textContent.length, fontSize, width].join(' ');
                });
            const { container, update } = await mountDayView({ data: { ...settings, zeitzone: 'Etc/GMT+2' } });
            const withTime = placesOf(container);

            await update({ data: { ...settings, zeitzone: 'nowhere' } });
            expect(placesOf(container)).toEqual(withTime);

            pass(5000);
            expect(placesOf(container)).toEqual(withTime);
        },
    );
});
