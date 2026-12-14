/**
 * The one “now” of a widget and the shared Takt behind it (ADR-0129).
 *
 * @module widgets/families/datetime/shared/now.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT as MOMENT, setDeviceClock, setDeviceZone } from '@/testing/deviceClock';
import { renderHook } from '@/testing/testHarness';
import type { Reported } from './missing';
import { useNow, type Now } from './now';

/** Lets time pass as it does in an open page. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => setDeviceClock());

describe('useNow', () => {
    it('moves on the change of the second, in every widget at once', () => {
        vi.setSystemTime(MOMENT + 400);
        const first = renderHook(() => useNow('second'));
        pass(350);
        const second = renderHook(() => useNow('second'));

        pass(249);
        expect([first.result.current?.at, second.result.current?.at]).toEqual([MOMENT, MOMENT]);

        pass(1);
        expect([first.result.current?.at, second.result.current?.at]).toEqual([MOMENT + 1000, MOMENT + 1000]);
    });

    it.each([
        ['after a pause in which no timer ran', 8 * 3_600_000],
        ['after the clock was set back', -3_600_000],
    ])('is right again within a second %s', (_case, jump) => {
        const { result } = renderHook(() => useNow('minute'));
        pass(10_300);

        vi.setSystemTime(MOMENT + jump);
        pass(1000);

        expect(result.current?.at).toBe(MOMENT + jump);
    });

    it('is right at once when the page becomes visible', () => {
        const { result } = renderHook(() => useNow('second'));

        vi.setSystemTime(MOMENT + 3_600_000);
        act(() => void document.dispatchEvent(new Event('visibilitychange')));

        expect(result.current?.at).toBe(MOMENT + 3_600_000);
    });

    it('draws nothing between two minutes for what shows minutes', () => {
        const drawn: Reported<Now>[] = [];
        renderHook(() => drawn.push(useNow('minute')));

        pass(59_999);
        expect(drawn).toHaveLength(1);

        pass(1);
        expect(drawn.map(now => now?.at)).toEqual([MOMENT, MOMENT + 60_000]);
    });

    it('follows the zone of the device while the page is open', () => {
        const { result } = renderHook(() => useNow('minute'));
        expect(result.current?.zone).toBe('Europe/Berlin');

        setDeviceZone('America/New_York');
        pass(1000);

        expect(result.current?.zone).toBe('America/New_York');
    });

    it('runs no timer without a widget that reads it', () => {
        const { unmount } = renderHook(() => useNow('second'));
        expect(vi.getTimerCount()).toBe(1);

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });
});
