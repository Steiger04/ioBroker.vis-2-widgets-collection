/**
 * What a new minute draws again in the Weltzeit, rendered from raw data (ADR-0129): each line of an Ort once at the
 * change of the minute, nothing between two minutes; the sky of a Tagesleiste only with a new calendar day of its Ort.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as StripSkyModule from '@/widgets/families/datetime/shared/StripSky';
import type * as PlaceRowModule from './PlaceRow';

/** How often a row and the sky of a Tagesleiste were drawn. */
const drawn = vi.hoisted(() => ({ rows: 0, skies: 0 }));

vi.mock('./PlaceRow', async importOriginal => {
    const original = await importOriginal<typeof PlaceRowModule>();
    // Runs as the counting one, so a redraw of its own (a new „now“) counts as well as one its parent causes.
    const counting = (props: PlaceRowModule.PlaceRowProps): ReactNode => {
        drawn.rows += 1;
        return original.default(props);
    };
    return { ...original, default: counting };
});

vi.mock('@/widgets/families/datetime/shared/StripSky', async importOriginal => {
    const original = await importOriginal<typeof StripSkyModule>();
    const counting = (props: StripSkyModule.StripSkyProps): ReactNode => {
        drawn.skies += 1;
        return original.default(props);
    };
    return { ...original, default: counting };
});

import { mountWorldClock } from '@/testing/worldClockScene';
import { setDeviceClock } from '@/testing/deviceClock';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** How often the rows (or the skies) were drawn while `step` ran. */
function drawnWhile(step: () => void, what: keyof typeof drawn = 'rows'): number {
    const before = drawn[what];
    step();
    return drawn[what] - before;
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

    it('draws the sky of a Tagesleiste again only with a new calendar day of its Ort', async () => {
        // 23:58 in London and in Lisbon.
        setDeviceClock(Date.parse('2026-09-04T22:58:00Z'));
        await mountWorldClock({
            data: { ortAnzahl: 2, zeitzone1: 'Europe/London', zeitzone2: 'Europe/Lisbon' },
        });
        pass(10_000);

        expect(drawnWhile(() => pass(50_000), 'skies')).toBe(0);
        expect(drawnWhile(() => pass(60_000), 'skies')).toBe(2);
    });
});
