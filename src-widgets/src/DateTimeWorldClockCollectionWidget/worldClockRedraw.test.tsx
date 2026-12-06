/**
 * What a new minute draws again in the Weltzeit, rendered from raw data (ADR-0129): each line of an Ort once at the
 * change of the minute, nothing between two minutes.
 *
 * @module DateTimeWorldClockCollectionWidget/worldClockRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as PlaceRowModule from './PlaceRow';

/** How often a row was drawn. */
const drawn = vi.hoisted(() => ({ rows: 0 }));

vi.mock('./PlaceRow', async importOriginal => {
    const original = await importOriginal<typeof PlaceRowModule>();
    // Runs as the counting one, so a redraw of its own (a new „now“) counts as well as one its parent causes.
    const counting = (props: PlaceRowModule.PlaceRowProps): ReactNode => {
        drawn.rows += 1;
        return original.default(props);
    };
    return { ...original, default: counting };
});

import { mountWorldClock } from '../lib/testing/worldClockScene';
import { setDeviceClock } from '../lib/testing/deviceClock';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** How often the rows were drawn while `step` ran. */
function drawnWhile(step: () => void): number {
    const before = drawn.rows;
    step();
    return drawn.rows - before;
}

beforeEach(() => setDeviceClock());

describe('the Weltzeit as the clock runs', () => {
    it('draws each line once as the minute changes and nothing between two minutes', async () => {
        await mountWorldClock({
            data: { ortAnzahl: 2, zeitzone1: 'Asia/Kathmandu', zeitzone2: 'Pacific/Chatham' },
        });
        // Settled: what it waits for has come or counts as missing (5 s), ten seconds into the minute.
        pass(10_000);

        expect(drawnWhile(() => pass(49_000))).toBe(0);
        expect(drawnWhile(() => pass(1_000))).toBe(2);
    });
});
