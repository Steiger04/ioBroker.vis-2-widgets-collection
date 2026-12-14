/**
 * Points in time in both directions (ADR-0120, Nachtrag 2026-11-29: writing follows the stored
 * time format): what the writer gives the device reads back as the same point in time.
 *
 * @module widgets/families/heating/shared/timePoint.test
 */
import { describe, expect, it } from 'vitest';

import { deviceTimePoint, parseTimePoint } from './timePoint';

/** Christmas Eve 2026, 18:30 local time. */
const EVE = new Date(2026, 11, 24, 18, 30).getTime();

describe('a pattern', () => {
    it('writes the local time with its tokens zero-padded', () => {
        expect(deviceTimePoint(new Date(2026, 2, 5, 7, 4).getTime(), 'YYYY_MM_DD HH:mm')).toBe('2026_03_05 07:04');
    });

    it('round-trips a pattern with minutes in local time', () => {
        const value = deviceTimePoint(EVE, 'YYYY_MM_DD HH:mm');
        expect(value).toBe('2026_12_24 18:30');
        expect(parseTimePoint(value, 'YYYY_MM_DD HH:mm')).toBe(EVE);
    });

    it('round-trips a pattern with seconds and other separators', () => {
        const time = new Date(2026, 6, 1, 9, 5, 7).getTime();
        const value = deviceTimePoint(time, 'DD.MM.YYYY HH:mm:ss');
        expect(value).toBe('01.07.2026 09:05:07');
        expect(parseTimePoint(value, 'DD.MM.YYYY HH:mm:ss')).toBe(time);
    });

    it('drops what the pattern does not carry', () => {
        const time = new Date(2026, 11, 24, 18, 30, 45, 500).getTime();
        expect(deviceTimePoint(time, 'YYYY_MM_DD HH:mm')).toBe('2026_12_24 18:30');
    });
});

describe('the named formats', () => {
    it('writes `iso` as ISO text in UTC and reads it back', () => {
        const time = Date.UTC(2026, 11, 24, 17, 30);
        const value = deviceTimePoint(time, 'iso');
        expect(value).toBe('2026-12-24T17:30:00.000Z');
        expect(parseTimePoint(value, 'iso')).toBe(time);
    });

    it('writes `timestamp` in milliseconds, the ioBroker convention, and reads it back', () => {
        expect(deviceTimePoint(EVE, 'timestamp')).toBe(EVE);
        expect(parseTimePoint(deviceTimePoint(EVE, 'timestamp'), 'timestamp')).toBe(EVE);
    });
});

describe('no point in time', () => {
    it('writes nothing for an invalid time', () => {
        expect(deviceTimePoint(Number.NaN, 'YYYY_MM_DD HH:mm')).toBeUndefined();
        expect(deviceTimePoint(Number.NaN, 'iso')).toBeUndefined();
        expect(deviceTimePoint(Number.NaN, 'timestamp')).toBeUndefined();
    });

    it('writes nothing for a format without a token', () => {
        expect(deviceTimePoint(EVE, 'never')).toBeUndefined();
    });
});
