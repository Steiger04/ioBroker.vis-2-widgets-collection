/**
 * The Himmelsband of the Tagesblick, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/skyBand.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { skyAt } from '@/widgets/families/datetime/shared/sky';
import { channelsOf } from '@/core/util/colorDerivation';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';
import { solidMix, solidRatio } from '@/core/theme/contrast';

beforeEach(() => setDeviceClock());

const TROMSO = { latitude: 69.65, longitude: 18.96 };

const mountBand = (scene: DayViewScene = {}): ReturnType<typeof mountDayView> =>
    mountDayView({ ...scene, data: { sonnendarstellung: 'himmelsband', ...scene.data } });

const bandOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-sky]');
const markOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-now]');

/** The part of the day that has passed at the mark, in percent. */
const markedAt = (container: HTMLElement): number => parseFloat(markOf(container)?.style.left ?? '');

/** What one sees at an hour of a day of 24: the night is blue, the day light, red only lies between them. */
function skyAtHour(container: HTMLElement, hour: number): string {
    const tones = bandOf(container)?.style.backgroundImage.match(/rgba?\([^)]*\)/g) ?? [];
    const { r, g, b } = channelsOf(tones[Math.round((hour / 24) * (tones.length - 1))]) ?? { r: 0, g: 0, b: 0 };
    return r > b ? 'red' : g > 128 ? 'day' : 'night';
}

describe('the Himmelsband', () => {
    it('shows the night, the sunrise, the day and the sunset where they are', async () => {
        const { container } = await mountBand();

        // The sun rises at 06:22 and sets at 19:48.
        expect([0, 4, 6.4, 9, 13, 17, 19.8, 23].map(hour => skyAtHour(container, hour))).toEqual([
            'night',
            'night',
            'red',
            'day',
            'day',
            'day',
            'red',
            'night',
        ]);
    });

    it.each([
        ['has a low sun at midnight on a polar day', '2026-06-21T10:00Z', ['red', 'day']],
        ['has a dusk at noon in the polar night', '2026-12-21T10:00Z', ['night', 'red']],
    ])('%s', async (_case, at, seen) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountBand({ system: TROMSO });

        expect([0, 12].map(hour => skyAtHour(container, hour))).toEqual(seen);
    });
});

describe('the Jetzt-Marke on the Himmelsband', () => {
    it.each([
        ['', '2026-09-04T14:05+02:00', 58.7],
        [' on a day of 25 hours', '2026-10-25T12:00+01:00', 52],
        [' at midnight', '2026-09-04T00:00+02:00', 0],
    ])('stands where the day has come to%s', async (_case, at, share) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountBand();

        expect(markedAt(container)).toBeCloseTo(share, 0);
    });

    it('moves with the time', async () => {
        const { container } = await mountBand();
        const before = markedAt(container);

        act(() => void vi.advanceTimersByTime(6 * 3_600_000));

        expect(markedAt(container) - before).toBeCloseTo(25, 1);
    });

    it('holds 3:1 over every colour of the band, whatever the card is', async () => {
        const { container } = await mountBand();
        const { backgroundColor, borderTopColor } = getComputedStyle(markOf(container) as HTMLElement);
        const tones = Array.from({ length: 41 }, (_, i) => skyAt(i - 20).low);
        // What the sky shows of the card, of the glass and of what is behind it: any grey.
        const beneath = Array.from({ length: 18 }, (_, i) => `rgb(${i * 15}, ${i * 15}, ${i * 15})`);
        const grounds = tones.flatMap(tone => beneath.map(card => solidMix(tone, card, 0.9) ?? ''));

        const ratio = (one: string, other: string): number => solidRatio(one, other) ?? NaN;
        expect(ratio(backgroundColor, borderTopColor)).toBeGreaterThanOrEqual(3);
        for (const ground of [...grounds, ...beneath]) {
            expect(Math.max(ratio(backgroundColor, ground), ratio(borderTopColor, ground))).toBeGreaterThanOrEqual(3);
        }
    });
});

describe('the place of the Himmelsband', () => {
    const box = { width: 480, height: 260 };
    /** The size of the time of day in px: it takes what the rest leaves it. */
    const timeOf = (container: HTMLElement): number =>
        parseFloat(
            getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement).fontSize,
        );

    it('carries no text', async () => {
        const { container } = await mountBand();

        expect(bandOf(container)?.parentElement?.textContent).toBe('');
    });

    it('stays, empty, without a usable place', async () => {
        const { container, update } = await mountBand({ box });
        const time = timeOf(container);
        await update({ data: { sonnendarstellung: 'himmelsband', standortBreite: '95', standortLaenge: '13' } });

        expect(bandOf(container)).toBeNull();
        expect(markOf(container)).toBeNull();
        expect(timeOf(container)).toBe(time);
    });

    it('is given up before the times of the sun', async () => {
        const { container } = await mountBand({ box: { width: 360, height: 140 } });

        expect(bandOf(container)).toBeNull();
        expect(container.textContent).toContain('06:22');
    });

    it.each<[string, DayViewScene]>([
        ['without any place', { system: {} }],
        ['in another Darstellung', { data: { sonnendarstellung: 'keine' } }],
    ])('is free %s', async (_case, scene) => {
        const { container } = await mountBand({ box });
        const other = await mountBand({ ...scene, box });

        expect(bandOf(other.container)).toBeNull();
        expect(timeOf(other.container)).toBeGreaterThan(timeOf(container));
    });
});
