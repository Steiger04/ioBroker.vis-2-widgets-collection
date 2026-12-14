/**
 * The Mondzeichen in the Tagesblick, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/moon.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';

beforeEach(() => setDeviceClock());

/**
 * The bright part of the moon as it is drawn, in percent of the disc and with its side; nothing without a
 * moon or while it is hidden. It lies between two half ellipses, one from the top down, one back up, the last
 * of the path.
 */
function moonOf(container: HTMLElement): string | undefined {
    const moon = container.querySelector<SVGElement>('[data-datetime-moon]');
    const path = moon?.querySelector('path')?.getAttribute('d');
    if (!moon || !path || moon.closest('[style*="hidden"]')) {
        return undefined;
    }
    const [down, up] = [...path.matchAll(/A\s?([\d.]+) 1 0 0 ([01])/g)]
        .slice(-2)
        .map(([, width, clockwise]) => (clockwise === '1' ? Number(width) : -Number(width)));
    return `${Math.round((Math.abs(down + up) / 2) * 100)} ${down - up > 0 ? 'right' : 'left'}`;
}

/** The side it is lit on. */
const sideOf = (container: HTMLElement): string | undefined => moonOf(container)?.split(' ')[1];

describe('the moon beside the date', () => {
    // USNO, „Complete Sun and Moon Data for One Day“: 49 % waning, 16 % waning, 82 % waxing.
    it.each([
        ['2026-09-04T12:00Z', 49, 'left'],
        ['2026-09-07T12:00Z', 16, 'left'],
        ['2026-09-22T12:00Z', 82, 'right'],
    ])('is lit at %s as USNO says (%i percent, %s)', async (at, percent, side) => {
        setDeviceClock(Date.parse(at));
        const [lit, litSide] = (moonOf((await mountDayView()).container) ?? '').split(' ');

        expect(litSide).toBe(side);
        expect(Math.abs(Number(lit) - percent)).toBeLessThanOrEqual(1);
    });

    it.each<[string, DayViewScene, string | undefined]>([
        ['Sydney', { data: { standortBreite: '-33,87', standortLaenge: '151,21' } }, 'right'],
        ['no place', { system: {} }, 'left'],
        ['a place that cannot be read', { data: { standortBreite: 'x' } }, undefined],
        ['no sun', { data: { sonnendarstellung: 'keine' } }, 'left'],
        ['no calendar week', { data: { kalenderwocheZeigen: false } }, 'left'],
        ['no moon', { data: { mondZeigen: false } }, undefined],
        ['no date', { data: { datumZeigen: false } }, undefined],
        ['no time', { data: { zeitzone: 'nowhere' } }, undefined],
    ])('with %s', async (_name, scene, side) => {
        expect(sideOf((await mountDayView(scene)).container)).toBe(side);
    });

    it('stands as in the north once a place stays missing', async () => {
        const { container } = await mountDayView({ data: { standortBreite: 'x' } });

        act(() => void vi.advanceTimersByTime(5000));
        expect(sideOf(container)).toBe('left');
    });
});
