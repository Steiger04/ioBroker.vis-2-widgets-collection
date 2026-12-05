/**
 * The Tageskurve of the Tagesblick, rendered from raw data.
 *
 * @module DateTimeDayViewCollectionWidget/curve.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayView } from '../lib/testing/dayViewScene';
import { setDeviceClock } from '../lib/testing/deviceClock';

beforeEach(() => setDeviceClock());

const curveOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-curve]');
const sunOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-sun-now]');
const timesOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-sun]');

/** How much of the day has passed where the sun stands, in percent. */
const passedAtSun = (container: HTMLElement): number => parseFloat(sunOf(container)?.style.left ?? '');

describe('the Tageskurve', () => {
    it('stands in a placed widget, its sun where the time is', async () => {
        const { container } = await mountDayView();
        expect(passedAtSun(container)).toBeCloseTo((100 * (14 * 60 + 5)) / (24 * 60), 3);

        act(() => void vi.advanceTimersByTime(60 * 60_000));
        expect(passedAtSun(container)).toBeCloseTo((100 * (15 * 60 + 5)) / (24 * 60), 3);
    });

    it.each(['00:00', '00:40', '12:00', '23:20', '23:59'])('has the whole sun in its room at %s', async time => {
        setDeviceClock(Date.parse(`2026-09-04T${time}+02:00`));
        const { container } = await mountDayView();
        const { left, marginLeft, width } = sunOf(container)?.style ?? {};
        const size = parseFloat(width ?? '');
        // Beside its times the drawing is that narrow.
        const room = 8 * size;

        // The sun stands centred on its place.
        const from = (parseFloat(left ?? '') / 100) * room + (parseFloat(marginLeft ?? '') || 0) - size / 2;
        expect(from).toBeGreaterThanOrEqual(0);
        expect(from + size).toBeLessThanOrEqual(room);
    });

    it('is gone with „keine“, and so are the times', async () => {
        const { container } = await mountDayView({ data: { sonnendarstellung: 'keine' } });

        expect(curveOf(container)).toBeNull();
        expect(timesOf(container)).toBeNull();
    });

    it('is gone without a Standort', async () => {
        const { container } = await mountDayView({ system: {} });

        expect(curveOf(container)).toBeNull();
    });

    it('leaves its room empty where the Standort cannot be used', async () => {
        const { container, update } = await mountDayView();
        const height = curveOf(container)?.style.height;

        await update({ data: { standortBreite: 'Berlin', standortLaenge: '13' } });
        expect(sunOf(container)).toBeNull();
        expect(curveOf(container)?.style.height).toBe(height);

        act(() => void vi.advanceTimersByTime(5000));
        expect(sunOf(container)).toBeNull();
        expect(curveOf(container)?.childElementCount).toBe(0);
    });

    it('goes before the times where there is no room for both', async () => {
        const { container } = await mountDayView({ box: { width: 360, height: 150 } });

        expect(curveOf(container)).toBeNull();
        expect(timesOf(container)).not.toBeNull();
    });
});
