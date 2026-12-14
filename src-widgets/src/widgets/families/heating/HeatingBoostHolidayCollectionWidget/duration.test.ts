/**
 * Durations in both directions (ADR-0120, Nachtrag 2026-11-29: writing follows the stored unit):
 * the minutes a card chooses reach the device in its unit and read back as the same length.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/duration.test
 */
import { describe, expect, it } from 'vitest';

import { durationMs } from '@/widgets/families/shared/timeFormat';
import { deviceDuration } from './duration';

describe('writing a duration', () => {
    it('round-trips whole minutes in `min`', () => {
        expect(deviceDuration(15, 'min')).toBe(15);
        expect(durationMs(deviceDuration(15, 'min')!, 'min')).toBe(15 * 60_000);
    });

    it('round-trips minutes in `s`', () => {
        expect(deviceDuration(5, 's')).toBe(300);
        expect(durationMs(deviceDuration(5, 's')!, 's')).toBe(5 * 60_000);
    });

    it('rounds up to whole units, since devices take no fractions', () => {
        expect(deviceDuration(2.5, 'min')).toBe(3);
        expect(deviceDuration(0.75, 's')).toBe(45);
        expect(deviceDuration(1 / 7, 's')).toBe(9);
    });

    it('does not round up a float error past a whole unit', () => {
        // 0.1 × 60 is 6.000000000000001 in floating point.
        expect(deviceDuration(0.1, 's')).toBe(6);
    });

    it('writes nothing for a negative or invalid duration', () => {
        expect(deviceDuration(-1, 'min')).toBeUndefined();
        expect(deviceDuration(Number.NaN, 's')).toBeUndefined();
        expect(deviceDuration(Number.POSITIVE_INFINITY, 'min')).toBeUndefined();
    });
});
