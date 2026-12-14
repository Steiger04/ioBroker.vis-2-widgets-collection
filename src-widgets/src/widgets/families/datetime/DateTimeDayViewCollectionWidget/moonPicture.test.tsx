/**
 * The Mondzeichen as a Mondbild, rendered from raw data: the picture once it stands, the drawn crescent until then,
 * upside down in the south, and drawn again only with a new phase step (ADR-0145 Nr. 6, 9).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/moonPicture.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as MoonPictureModule from '@/widgets/families/datetime/shared/moonPictureCore';

/** Every picture drawn, and the gate the maps wait behind. */
const drawn = vi.hoisted(() => ({
    wants: [] as MoonPictureModule.MoonPictureWant[],
    open: (): void => undefined,
    gate: Promise.resolve(),
}));

// The browser's part: plain maps once the gate opens, a picture named by its size.
vi.mock('@/widgets/families/datetime/shared/moonCanvas', () => {
    const flat = (grey: number): MoonPictureModule.MoonMaps['color'] => ({
        w: 32,
        h: 16,
        px: new Uint8ClampedArray(32 * 16 * 4).fill(grey),
    });
    return {
        loadMoonMaps: async (): Promise<MoonPictureModule.MoonMaps> => {
            await drawn.gate;
            return { color: flat(200), height: flat(128) };
        },
        encodePicture: (_px: Uint8ClampedArray, size: number): string => `data:image/png;base64,${size}`,
    };
});

vi.mock('@/widgets/families/datetime/shared/moonPictureCore', async importOriginal => {
    const original = await importOriginal<typeof MoonPictureModule>();
    const counting: typeof original.moonPixels = (want, maps) => {
        drawn.wants.push(want);
        return original.moonPixels(want, maps);
    };
    return { ...original, moonPixels: counting };
});

import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView } from '@/testing/dayViewScene';

/** Lets time pass, and what it brought settle. */
async function pass(ms: number): Promise<void> {
    await act(async () => {
        vi.advanceTimersByTime(ms);
        for (let tick = 0; tick < 10; tick += 1) {
            await Promise.resolve();
        }
    });
}

/** The picture the Mondzeichen shows; nothing while it shows the crescent. */
const pictureOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-datetime-moon] [data-datetime-moon-picture]')?.getAttribute('href');

/** Whether the Mondzeichen shows the drawn crescent. */
const crescentOf = (container: HTMLElement): boolean => !!container.querySelector('[data-datetime-moon] path');

/** The size the picture of the Mondzeichen is drawn at: the disc of a sign 1.2 em of the week, in device px. */
function signPictureSize(container: HTMLElement): number {
    const week = container.querySelector<HTMLElement>('[data-datetime-moon]')?.parentElement;
    return Math.round((1.2 * parseFloat(week?.style.fontSize || getComputedStyle(week!).fontSize)) / 1.1);
}

// The pictures stay drawn for the page, as in the host: each test asks for its own days.
beforeEach(() => {
    drawn.wants.length = 0;
    drawn.gate = new Promise(resolve => {
        drawn.open = resolve;
    });
});

describe('the Mondzeichen as a Mondbild', () => {
    it('shows the drawn crescent until the picture stands, then the picture alone', async () => {
        setDeviceClock(Date.parse('2026-09-22T12:00:00Z'));
        const { container } = await mountDayView();

        expect(pictureOf(container)).toBeUndefined();
        expect(crescentOf(container)).toBe(true);

        drawn.open();
        await pass(0);

        // At one device px per CSS px.
        expect(pictureOf(container)).toBe(`data:image/png;base64,${signPictureSize(container)}`);
        expect(crescentOf(container)).toBe(false);
    });

    it('is drawn as in the north without a place, and turned round in Sydney', async () => {
        setDeviceClock(Date.parse('2026-09-10T12:00:00Z'));
        drawn.open();
        await mountDayView({ system: {} });
        await pass(0);
        await mountDayView({ data: { standortBreite: '-33,87', standortLaenge: '151,21' } });
        await pass(0);

        expect(drawn.wants.map(want => want.south)).toEqual([false, true]);
    });

    it('draws no picture again while the phase step stays, and one with the next step', async () => {
        setDeviceClock(Date.parse('2026-09-28T12:00:00Z'));
        drawn.open();
        await mountDayView();
        await pass(0);
        // A step is 1/500 of 29.53 days, about 85 minutes: ten minutes stay within it here.
        for (let minute = 0; minute < 10; minute += 1) {
            await pass(60_000);
        }

        expect(drawn.wants).toHaveLength(1);

        await pass(3 * 60 * 60_000);

        expect(drawn.wants.length).toBeGreaterThan(1);
        expect(new Set(drawn.wants.map(want => want.phase)).size).toBe(drawn.wants.length);
    });
});

describe('the night side of the Mondbild', () => {
    it('is soft on a light card', async () => {
        setDeviceClock(Date.parse('2026-09-12T12:00:00Z'));
        drawn.open();
        await mountDayView();
        await pass(0);

        expect(drawn.wants.map(want => want.softNight)).toEqual([true]);
    });

    it('covers in the sky of the Horizont, whatever the card', async () => {
        // The last quarter stands in the east before dawn.
        setDeviceClock(Date.parse('2026-09-05T03:00+02:00'));
        drawn.open();
        const { container } = await mountDayView({ data: { sonnendarstellung: 'horizont' } });
        await pass(0);

        expect(container.querySelector('[data-datetime-horizon-moon] [data-datetime-moon-picture]')).not.toBeNull();
        // The Mondzeichen on the light card is soft, the moon in the sky is not.
        expect(drawn.wants.map(want => want.softNight).sort()).toEqual([false, true]);
    });
});
