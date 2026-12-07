/**
 * What a new minute or second draws again in the 24-hour ring, rendered from raw data (ADR-0129): the Jetzt-Marke,
 * the time and the date each minute, the seconds each second; the face with its hours never with the time.
 *
 * @module DateTimeDayRingCollectionWidget/ringRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as NowMarkModule from './NowMark';
import type * as RingDateModule from './RingDate';
import type * as RingFaceModule from './RingFace';
import type * as RingTimeModule from './RingTime';

/** How often each was drawn. */
const drawn = vi.hoisted(() => ({ face: 0, mark: 0, time: 0, date: 0 }));

/**
 * The component as before, counting each time it is drawn: it runs as the counting one, so a redraw of its own (a
 * new „now“) counts as well as one its parent causes.
 */
const counted = vi.hoisted(
    () =>
        <P,>(name: 'face' | 'mark' | 'time' | 'date', component: (props: P) => ReactNode) =>
        (props: P): ReactNode => {
            drawn[name] += 1;
            return component(props);
        },
);

vi.mock('./RingFace', async importOriginal => {
    const original = await importOriginal<typeof RingFaceModule>();
    // The face is a memo: count what it draws, not what its parent asks.
    const { memo } = await import('react');
    const inner = (original.default as unknown as { type: (props: RingFaceModule.RingFaceProps) => ReactNode }).type;
    return { ...original, default: memo(counted('face', inner)) };
});
vi.mock('./NowMark', async importOriginal => {
    const original = await importOriginal<typeof NowMarkModule>();
    return { ...original, default: counted('mark', original.default) };
});
vi.mock('./RingTime', async importOriginal => {
    const original = await importOriginal<typeof RingTimeModule>();
    return { ...original, default: counted('time', original.default) };
});
vi.mock('./RingDate', async importOriginal => {
    const original = await importOriginal<typeof RingDateModule>();
    return { ...original, default: counted('date', original.default) };
});

import { mountDayRing } from '../lib/testing/dayRingScene';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { drawnAngleOf } from '../lib/testing/drawnAngle';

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
    return {
        face: drawn.face - before.face,
        mark: drawn.mark - before.mark,
        time: drawn.time - before.time,
        date: drawn.date - before.date,
    };
}

const angleOf = (container: HTMLElement): number => drawnAngleOf(container.querySelector('[data-datetime-now]'));

beforeEach(() => setDeviceClock());

describe('the Jetzt-Marke of the ring', () => {
    it('moves each minute by a quarter of a degree, the time with it', async () => {
        const { container } = await mountSettled();

        pass(50_000);

        expect(angleOf(container)).toBeCloseTo(31.5, 5);
        expect(container.querySelector('[data-datetime-clock]')?.textContent).toBe('14:06');

        pass(60 * 60_000);

        expect(angleOf(container)).toBeCloseTo(46.5, 5);
    });
});

describe('a new minute in the ring', () => {
    it('draws the Jetzt-Marke, the time and the date again, never the face with its hours', async () => {
        await mountSettled();

        const redrawn = drawnWhile(() => pass(50_000));

        expect(redrawn).toEqual({ face: 0, mark: 1, time: 1, date: 1 });
    });

    it('draws nothing between two minutes without seconds', async () => {
        await mountSettled();

        const redrawn = drawnWhile(() => pass(49_000));

        expect(redrawn).toEqual({ face: 0, mark: 0, time: 0, date: 0 });
    });

    it('draws only the time each second with seconds', async () => {
        const { container } = await mountSettled({ data: { sekundenZeigen: true } });

        // One beat at a time: within one act React draws once.
        const redrawn = drawnWhile(() => [1, 2, 3].forEach(() => pass(1_000)));

        expect(container.querySelector('[data-datetime-clock]')?.textContent).toBe('14:05 13');
        expect(redrawn).toEqual({ face: 0, mark: 0, time: 3, date: 0 });
    });
});
