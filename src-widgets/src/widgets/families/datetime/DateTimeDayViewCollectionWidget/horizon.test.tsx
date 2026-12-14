/**
 * The Horizont of the Tagesblick, rendered from raw data: a landscape under the Szenenhimmel in the place of the
 * Tageskurve, with the sun, the stars and the moon where they stand (ADR-0145 Nr. 3, 9).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/horizon.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';

beforeEach(() => setDeviceClock());

const HORIZON = { sonnendarstellung: 'horizont' };

const mountHorizon = (scene: DayViewScene = {}): ReturnType<typeof mountDayView> =>
    mountDayView({ ...scene, data: { ...HORIZON, ...scene.data } });

const horizonOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-horizon]');
const sunOf = (container: HTMLElement): HTMLElement | null =>
    container.querySelector('[data-datetime-horizon] [data-datetime-horizon-sun]');
const timesOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-sun]');

describe('the Horizont', () => {
    it('stands in the place of the Tageskurve, its times beside it, and nothing written on it', async () => {
        const { container } = await mountHorizon();
        const curve = (await mountDayView()).container.querySelector<HTMLElement>('[data-datetime-curve]');

        expect(horizonOf(container)).not.toBeNull();
        expect(container.querySelector('[data-datetime-curve]')).toBeNull();
        expect(horizonOf(container)?.style.height).toBe(curve?.style.height);
        expect(timesOf(container)?.textContent).toBe(
            (await mountDayView()).container.querySelector('[data-datetime-sun]')?.textContent,
        );
        expect(horizonOf(container)?.textContent).toBe('');
    });
});

/** Where a part stands across the Horizont, in percent of its width. */
const across = (element: HTMLElement | null): number => parseFloat(element?.style.left ?? '');

describe('what the Horizont shows', () => {
    const TROMSO = { latitude: 69.65, longitude: 18.96 };
    const SYDNEY = { latitude: -33.87, longitude: 151.21 };

    it.each([
        ['in the morning left of the south, Berlin', '2026-09-04T09:00+02:00', undefined, 'left'],
        ['in the afternoon right of the south, Berlin', '2026-09-04T16:00+02:00', undefined, 'right'],
        ['in the afternoon left of the north, Sydney', '2026-09-04T15:00+10:00', SYDNEY, 'left'],
    ])('has the sun %s', async (_case, at, system, side) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountHorizon(system && { system });

        expect(sunOf(container)).not.toBeNull();
        expect(across(sunOf(container))).toSatisfy((left: number) => (side === 'left' ? left < 50 : left > 50));
    });

    it('has neither stars nor the moon low by day, and stars and the moon but no sun deep in the night', async () => {
        setDeviceClock(Date.parse('2026-09-04T14:05+02:00'));
        const day = (await mountHorizon()).container;
        expect(day.querySelectorAll('[data-datetime-horizon-star]')).toHaveLength(0);

        setDeviceClock(Date.parse('2026-09-05T03:00+02:00'));
        const night = (await mountHorizon()).container;
        expect(sunOf(night)).toBeNull();
        expect(night.querySelectorAll('[data-datetime-horizon-star]').length).toBeGreaterThan(10);
        // The last quarter has risen before midnight and stands in the east, left of the south.
        expect(across(night.querySelector('[data-datetime-horizon-moon]'))).toBeLessThan(50);
    });

    it('shows by day only the lit part of the moon in the sky, deep in the night its whole disc', async () => {
        const moonAt = async (moment: string): Promise<HTMLElement> => {
            setDeviceClock(Date.parse(moment));
            const { container } = await mountHorizon();
            return container.querySelector<HTMLElement>('[data-datetime-horizon-moon]')!;
        };
        const blendOf = (moon: HTMLElement): string => moon.style.mixBlendMode;

        // The last quarter stands in the west on the morning of that day.
        expect(blendOf(await moonAt('2026-09-04T09:30+02:00'))).toBe('screen');
        expect(blendOf(await moonAt('2026-09-05T03:00+02:00'))).toBe('');
    });

    it('shows the polar night without a sun and the midnight sun behind one, in the north', async () => {
        setDeviceClock(Date.parse('2026-12-21T10:00Z'));
        const polarNight = (await mountHorizon({ system: TROMSO })).container;
        expect(horizonOf(polarNight)).not.toBeNull();
        expect(sunOf(polarNight)).toBeNull();
        expect(timesOf(polarNight)?.textContent).toBe('datetime_polarnacht');

        setDeviceClock(Date.parse('2026-06-21T22:00Z'));
        const midnightSun = (await mountHorizon({ system: TROMSO })).container;
        expect(across(sunOf(midnightSun))).toSatisfy((left: number) => left < 5 || left > 95);
    });
});

describe('the Horizont without a usable Standort', () => {
    it('is gone without one, as every Sonnendarstellung, and so are the times', async () => {
        const { container } = await mountHorizon({ system: {} });

        expect(horizonOf(container)).toBeNull();
        expect(timesOf(container)).toBeNull();
    });

    it('leaves its room empty where the Standort cannot be used', async () => {
        const { container, update } = await mountHorizon();
        const height = horizonOf(container)?.style.height;

        await update({ data: { ...HORIZON, standortBreite: 'Berlin', standortLaenge: '13' } });
        act(() => void vi.advanceTimersByTime(5000));
        expect(horizonOf(container)?.style.height).toBe(height);
        expect(horizonOf(container)?.childElementCount).toBe(0);
    });
});

describe('what a new minute paints again', () => {
    /** Every sky painted onto a canvas; happy-dom has none, so the canvas takes the pixels and counts them. */
    function countPaints(): { readonly count: () => number; readonly last: () => ImageData | undefined } {
        let count = 0;
        let last: ImageData | undefined;
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
            () =>
                ({
                    putImageData: (image: ImageData) => {
                        count += 1;
                        last = image;
                    },
                }) as unknown as CanvasRenderingContext2D,
        );
        vi.stubGlobal(
            'ImageData',
            class {
                constructor(
                    readonly data: Uint8ClampedArray,
                    readonly width: number,
                    readonly height: number,
                ) {}
            },
        );
        return { count: () => count, last: () => last };
    }

    /** Lets the minutes pass one by one, each drawn. */
    const pass = (minutes: number): void => {
        for (let minute = 0; minute < minutes; minute += 1) {
            act(() => void vi.advanceTimersByTime(60_000));
        }
    };

    it('is nothing while the sun stays within a tenth of a degree, round its highest at noon', async () => {
        const paints = countPaints();
        setDeviceClock(Date.parse('2026-09-04T13:10+02:00'));
        await mountHorizon();
        const first = paints.count();
        expect(first).toBeGreaterThan(0);

        pass(5);
        expect(paints.count()).toBe(first);
    });

    it('is nothing while the sun moves on at one height, its brightness following it across', async () => {
        // Near the pole the summer sun circles at one height: 15° on in an hour, a thousandth of a degree higher.
        const paints = countPaints();
        setDeviceClock(Date.parse('2026-06-21T12:00Z'));
        const { container } = await mountHorizon({ system: { latitude: 89.9, longitude: 0 } });
        /** Where the brightest of the painted sky stands now, as a part of the width. */
        const brightestShown = (): number => {
            // The canvas may hold the round of the sky more than once across.
            const canvas = container.querySelector<HTMLElement>('[data-datetime-horizon] canvas')!;
            const image = paints.last()!;
            const columns = image.width / (parseFloat(canvas.style.width) / 100);
            let brightest = 0;
            let at = 0;
            for (let i = 0; i < image.width * image.height; i += 1) {
                const light = image.data[4 * i] + image.data[4 * i + 1] + image.data[4 * i + 2];
                if (i % image.width < columns && light > brightest) {
                    brightest = light;
                    at = i % image.width;
                }
            }
            const shift = -parseFloat(/translateX\((-?[\d.]+)%\)/.exec(canvas.style.transform)?.[1] ?? '0') / 50;
            return ((((at + 0.5) / columns - shift) % 1) + 1) % 1;
        };
        const first = paints.count();
        const before = { sky: brightestShown(), sun: across(sunOf(container)) / 100 };

        pass(60);
        expect(paints.count()).toBe(first);
        const sunMoved = across(sunOf(container)) / 100 - before.sun;
        expect(sunMoved).toBeGreaterThan(0.04);
        expect(Math.abs(brightestShown() - before.sky - sunMoved)).toBeLessThan(0.001);
    });

    it('is nothing all night long, where the sky stays dark', async () => {
        const paints = countPaints();
        setDeviceClock(Date.parse('2026-12-21T23:00+01:00'));
        await mountHorizon();
        const first = paints.count();

        pass(3 * 60);
        expect(paints.count()).toBe(first);
    });

    it('is the sky once a minute while the sun goes down', async () => {
        const paints = countPaints();
        setDeviceClock(Date.parse('2026-09-04T19:00+02:00'));
        await mountHorizon();
        const first = paints.count();

        pass(10);
        expect(paints.count() - first).toBeGreaterThanOrEqual(8);
        expect(paints.count() - first).toBeLessThanOrEqual(10);
    });
});
