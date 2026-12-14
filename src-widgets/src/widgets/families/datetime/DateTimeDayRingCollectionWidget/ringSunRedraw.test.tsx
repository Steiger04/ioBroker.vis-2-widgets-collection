/**
 * What a new minute draws again of the sun of the 24-hour ring, rendered from raw data (ADR-0129): the sun line each
 * minute, the sky only with a new day, place, theme or size.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringSunRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as RingSkyBandModule from './RingSkyBand';
import type * as RingSunModule from './RingSun';

/** How often each was drawn. */
const drawn = vi.hoisted(() => ({ sky: 0, sun: 0 }));

/** The component as before, counting each time it is drawn, also when it draws again by itself. */
const counted = vi.hoisted(
    () =>
        <P,>(name: 'sky' | 'sun', component: (props: P) => ReactNode) =>
        (props: P): ReactNode => {
            drawn[name] += 1;
            return component(props);
        },
);

vi.mock('./RingSkyBand', async importOriginal => {
    const original = await importOriginal<typeof RingSkyBandModule>();
    // The band of the sky is a memo: count what it draws, not what its parent asks.
    const { memo } = await import('react');
    const inner = (original.default as unknown as { type: (props: RingSkyBandModule.RingSkyBandProps) => ReactNode })
        .type;
    return { ...original, default: memo(counted('sky', inner)) };
});
vi.mock('./RingSun', async importOriginal => {
    const original = await importOriginal<typeof RingSunModule>();
    return { ...original, default: counted('sun', original.default) };
});

import { mountDayRing } from '@/testing/dayRingScene';
import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The ring once what it waits for has come or counts as missing (5 s), ten seconds into the minute. */
async function mountSettled(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    const mounted = await mountDayRing(scene);
    pass(10_000);
    return mounted;
}

/** What was drawn while `step` ran. */
function drawnWhile(step: () => void): typeof drawn {
    const before = { ...drawn };
    step();
    return { sky: drawn.sky - before.sky, sun: drawn.sun - before.sun };
}

const skyOf = (container: HTMLElement): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-sky]')?.style.backgroundImage;

beforeEach(() => setDeviceClock());

describe('the sun of the ring over the minutes', () => {
    it('draws nothing between two minutes', async () => {
        await mountSettled();

        expect(drawnWhile(() => pass(49_000))).toEqual({ sky: 0, sun: 0 });
    });

    it('draws the sun line at a new minute, never the sky', async () => {
        await mountSettled();

        expect(drawnWhile(() => pass(50_000))).toEqual({ sky: 0, sun: 1 });
    });

    it('draws the sky again with seconds neither', async () => {
        await mountSettled({ data: { sekundenZeigen: true } });

        expect(drawnWhile(() => [1, 2, 3].forEach(() => pass(1_000)))).toEqual({ sky: 0, sun: 0 });
    });

    it('draws the sky of the next day at midnight, once', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:58:00Z'));
        const { container } = await mountSettled();
        const today = skyOf(container);

        const redrawn = drawnWhile(() => [1, 2].forEach(() => pass(60_000)));

        expect(redrawn.sky).toBe(1);
        expect(skyOf(container)).not.toBe(today);
    });

    it('draws the sky of a new Standort', async () => {
        const { container, update } = await mountSettled();
        const berlin = skyOf(container);

        const before = drawn.sky;
        await update({ data: { standortBreite: '-33.87', standortLaenge: '151.21' } });

        expect(drawn.sky - before).toBe(1);
        expect(skyOf(container)).not.toBe(berlin);
    });
});
