/**
 * Calendar days in a zone: which one a time lies on, and from when to when it lasts.
 *
 * @module lib/datetime/calendarDay.test
 */
import { describe, expect, it } from 'vitest';

import { calendarDayOf, isoWeekOf, startOfDay } from './calendarDay';

const HOUR = 3_600_000;

/** The day as its date: midnight UTC, where a Date has it. */
const dateOf = (day: number): string => new Date(day * 24 * HOUR).toISOString().slice(0, 10);

describe('a calendar day', () => {
    it.each([
        ['2026-09-04T12:05:00Z', 'Europe/Berlin', '2026-09-04'],
        ['2026-09-04T21:59:59Z', 'Europe/Berlin', '2026-09-04'],
        ['2026-09-04T22:00:00Z', 'Europe/Berlin', '2026-09-05'],
        ['2026-12-31T10:00:00Z', 'Pacific/Kiritimati', '2027-01-01'],
        ['2027-01-01T10:59:00Z', 'Pacific/Pago_Pago', '2026-12-31'],
    ])('at %s in %s is %s', (at, zone, date) => {
        expect(dateOf(calendarDayOf(Date.parse(at), zone))).toBe(date);
    });

    it.each([
        ['2026-09-04', 'Europe/Berlin', '2026-09-03T22:00:00Z', 24],
        ['2026-03-29', 'Europe/Berlin', '2026-03-28T23:00:00Z', 23],
        ['2026-10-25', 'Europe/Berlin', '2026-10-24T22:00:00Z', 25],
        ['2026-09-27', 'Pacific/Auckland', '2026-09-26T12:00:00Z', 23],
        ['2026-04-05', 'Pacific/Auckland', '2026-04-04T11:00:00Z', 25],
        // Its clocks are put forward at midnight: the day starts at 01:00.
        ['2026-09-06', 'America/Santiago', '2026-09-06T04:00:00Z', 23],
        ['2026-01-01', 'Pacific/Kiritimati', '2025-12-31T10:00:00Z', 24],
        ['2026-01-01', 'Asia/Kathmandu', '2025-12-31T18:15:00Z', 24],
    ])('%s in %s starts at %s and has %i hours', (date, zone, start, hours) => {
        const day = Date.parse(date) / (24 * HOUR);

        expect(startOfDay(day, zone)).toBe(Date.parse(start));
        expect(startOfDay(day + 1, zone) - startOfDay(day, zone)).toBe(hours * HOUR);
    });
});

describe('the week of a calendar day', () => {
    it.each([
        ['2026-09-04', 36],
        ['2025-12-28', 52],
        ['2025-12-29', 1],
        ['2026-12-31', 53],
        ['2027-01-01', 53],
        ['2027-01-03', 53],
        ['2027-01-04', 1],
        ['2023-01-01', 52],
    ])('of %s is %i, as ISO counts', (date, week) => {
        expect(isoWeekOf(Date.parse(date) / 86_400_000)).toBe(week);
    });
});
