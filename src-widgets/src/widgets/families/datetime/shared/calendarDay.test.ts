/**
 * Calendar days in a zone: which one a time lies on, and from when to when it lasts.
 *
 * @module widgets/families/datetime/shared/calendarDay.test
 */
import { describe, expect, it } from 'vitest';

import { calendarDayOf, dayMeantBy, isoWeekOf, startOfDay } from './calendarDay';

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

describe('the calendar day a server meant by its midnight (ADR-0130)', () => {
    it.each([
        // Server zone, its midnight in UTC: the day is the same wherever the widget runs.
        ['UTC', '2026-09-04T00:00:00Z'],
        ['Europe/Berlin', '2026-09-03T22:00:00Z'],
        ['Pacific/Honolulu (UTC−10)', '2026-09-04T10:00:00Z'],
        ['Pacific/Chatham in its summer (UTC+13:45)', '2026-09-03T10:15:00Z'],
        ['America/New_York', '2026-09-04T04:00:00Z'],
        ['Asia/Kolkata', '2026-09-03T18:30:00Z'],
    ])('is the day of that midnight, with the server in %s', (_server, midnight) => {
        expect(dateOf(dayMeantBy(Date.parse(midnight)))).toBe('2026-09-04');
    });

    it('is a day off only for servers beyond UTC−10 and UTC+13:45', () => {
        // Kiritimati (UTC+14) writes 10:00 UTC of the day before, Pago Pago (UTC−11) 11:00 UTC of the day.
        expect(dateOf(dayMeantBy(Date.parse('2026-09-03T10:00:00Z')))).toBe('2026-09-03');
        expect(dateOf(dayMeantBy(Date.parse('2026-09-04T11:00:00Z')))).toBe('2026-09-05');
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
