/**
 * What a beat draws again in the clock face of the Tagesring, rendered from raw data (ADR-0129): without seconds
 * nothing between two minutes; with seconds the second hand alone; a new minute the minute and hour hands; the face
 * with its ticks and numerals never with the time, and the date only on a new day.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dialRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as DialDateModule from './DialDate';
import type * as DialFaceModule from './DialFace';
import type * as DialHandsModule from './DialHands';
import type * as SecondHandModule from './SecondHand';

type Part = 'face' | 'hands' | 'second' | 'date';

/** How often each was drawn. */
const drawn = vi.hoisted(() => ({ face: 0, hands: 0, second: 0, date: 0 }));

/**
 * The component as before, counting each time it is drawn: it runs as the counting one, so a redraw of its own (a
 * new „now“) counts as well as one its parent causes.
 */
const counted = vi.hoisted(
    () =>
        <P,>(name: 'face' | 'hands' | 'second' | 'date', component: (props: P) => ReactNode) =>
        (props: P): ReactNode => {
            drawn[name] += 1;
            return component(props);
        },
);

/** The inner component of a memo. */
const innerOf = vi.hoisted(
    () =>
        <P,>(component: unknown): ((props: P) => ReactNode) =>
            (component as { type: (props: P) => ReactNode }).type,
);

vi.mock('./DialFace', async importOriginal => {
    const original = await importOriginal<typeof DialFaceModule>();
    // A memo: count what it draws, not what its parent asks.
    const { memo } = await import('react');
    return { ...original, default: memo(counted('face', innerOf<DialFaceModule.DialFaceProps>(original.default))) };
});
vi.mock('./DialDate', async importOriginal => {
    const original = await importOriginal<typeof DialDateModule>();
    const { memo } = await import('react');
    return { ...original, default: memo(counted('date', innerOf<DialDateModule.DialDateProps>(original.default))) };
});
vi.mock('./DialHands', async importOriginal => {
    const original = await importOriginal<typeof DialHandsModule>();
    return { ...original, default: counted('hands', original.default) };
});
vi.mock('./SecondHand', async importOriginal => {
    const original = await importOriginal<typeof SecondHandModule>();
    return { ...original, default: counted('second', original.default) };
});

import { mountDayRing } from '@/testing/dayRingScene';
import type { DateTimeScene } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The face once what it waits for has come or counts as missing (5 s), ten seconds into the minute. */
async function mountSettled(data: DateTimeScene['data'] = {}): Promise<void> {
    await mountDayRing({ data: { darstellung: 'zifferblatt', ...data } });
    pass(10_000);
}

/** What was drawn while `step` ran. */
function drawnWhile(step: () => void): Record<Part, number> {
    const before = { ...drawn };
    step();
    return {
        face: drawn.face - before.face,
        hands: drawn.hands - before.hands,
        second: drawn.second - before.second,
        date: drawn.date - before.date,
    };
}

beforeEach(() => setDeviceClock());

describe('a beat in the clock face', () => {
    it('draws nothing between two minutes without seconds', async () => {
        await mountSettled();

        const redrawn = drawnWhile(() => [1, 2, 3].forEach(() => pass(1_000)));

        expect(redrawn).toEqual({ face: 0, hands: 0, second: 0, date: 0 });
    });

    it('draws only the second hand each second with seconds', async () => {
        await mountSettled({ sekundenZeigen: true });

        // One beat at a time: within one act React draws once.
        const redrawn = drawnWhile(() => [1, 2, 3].forEach(() => pass(1_000)));

        expect(redrawn).toEqual({ face: 0, hands: 0, second: 3, date: 0 });
    });

    it('draws the minute and hour hands at a new minute, never the face or the date', async () => {
        await mountSettled();

        const redrawn = drawnWhile(() => pass(50_000));

        expect(redrawn).toEqual({ face: 0, hands: 1, second: 0, date: 0 });
    });

    it('draws the date again on a new day', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:59:00Z'));
        await mountDayRing({ data: { darstellung: 'zifferblatt' } });

        const redrawn = drawnWhile(() => pass(60_000));

        expect(redrawn).toMatchObject({ face: 0, hands: 1, date: 1 });
    });
});
