/**
 * The next occurrence of a Tageszeit on its Wochentage (ADR-0132 no. 5, ADR-0133 no. 5): today while it lies ahead,
 * else the next chosen day, at most seven days on, in the widget's zone; no day chosen is no occurrence. The
 * Wochentag is the calendar day in that zone; on the nights the clocks change the time-of-day rule holds.
 *
 * @module widgets/families/datetime/shared/zoneClock.test
 */
import { describe, expect, it } from 'vitest';

import { nextOccurrence } from './zoneClock';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const at = (iso: string): number => Date.parse(iso);
const time = (hours: number, minutes = 0): number => hours * HOUR + minutes * MINUTE;

/** The Prüfmoment: Friday, 4 September 2026, 14:05 in Berlin, Saturday 00:05 in Auckland. */
const PRUEFMOMENT = at('2026-09-04T12:05:00Z');
const BERLIN = { at: PRUEFMOMENT, zone: 'Europe/Berlin' };
const WERKTAGS = [1, 2, 3, 4, 5];

describe('the next occurrence on Wochentage', () => {
    it('goes over the weekend: 06:30 Mo–Fr after Friday morning is Monday', () => {
        expect(nextOccurrence(time(6, 30), BERLIN, WERKTAGS)).toBe(at('2026-09-07T04:30:00Z'));
    });

    it('is today while the time lies ahead, else the next chosen day, at most seven days on', () => {
        expect(nextOccurrence(time(16), BERLIN, [5])).toBe(at('2026-09-04T14:00:00Z'));
        expect(nextOccurrence(time(14, 5), BERLIN, [5])).toBe(PRUEFMOMENT);
        expect(nextOccurrence(time(6, 30), BERLIN, [5])).toBe(at('2026-09-11T04:30:00Z'));
        expect(nextOccurrence(time(6, 30), BERLIN, [0, 6])).toBe(at('2026-09-05T04:30:00Z'));
    });

    it('has none on no day', () => {
        expect(nextOccurrence(time(6, 30), BERLIN, [])).toBeUndefined();
    });

    it('recurs daily without Wochentage and with all seven', () => {
        expect(nextOccurrence(time(6, 30), BERLIN)).toBe(at('2026-09-05T04:30:00Z'));
        expect(nextOccurrence(time(6, 30), BERLIN, undefined)).toBe(at('2026-09-05T04:30:00Z'));
        expect(nextOccurrence(time(6, 30), BERLIN, [0, 1, 2, 3, 4, 5, 6])).toBe(at('2026-09-05T04:30:00Z'));
    });

    it('takes the Wochentag of the widget’s zone, not the device’s: in Auckland it is Saturday already', () => {
        const auckland = { at: PRUEFMOMENT, zone: 'Pacific/Auckland' };
        // Saturday 06:30 in Auckland (NZST, +12).
        expect(nextOccurrence(time(6, 30), auckland, [6])).toBe(at('2026-09-04T18:30:00Z'));
        // Friday is past there: the next one, a week on.
        expect(nextOccurrence(time(6, 30), auckland, [5])).toBe(at('2026-09-10T18:30:00Z'));
    });
});

describe('the next occurrence on the nights the clocks change', () => {
    it('in Berlin’s spring night 02:30 occurs at 03:30, in the autumn night the earlier 02:30 counts', () => {
        const springSaturday = { at: at('2026-03-28T11:00:00Z'), zone: 'Europe/Berlin' };
        expect(nextOccurrence(time(2, 30), springSaturday, [0])).toBe(at('2026-03-29T01:30:00Z'));
        const autumnSaturday = { at: at('2026-10-24T10:00:00Z'), zone: 'Europe/Berlin' };
        expect(nextOccurrence(time(2, 30), autumnSaturday, [0])).toBe(at('2026-10-25T00:30:00Z'));
    });

    it('in Auckland on 5 April the earlier 02:30 counts, on 27 September 02:30 occurs at 03:30', () => {
        // Saturday 4 April, 12:00 NZDT (+13); on Sunday 03:00 NZDT the clocks go back to 02:00 NZST.
        const aprilSaturday = { at: at('2026-04-03T23:00:00Z'), zone: 'Pacific/Auckland' };
        expect(nextOccurrence(time(2, 30), aprilSaturday, [0])).toBe(at('2026-04-04T13:30:00Z'));
        // Saturday 26 September, 12:00 NZST (+12); on Sunday 02:00 NZST the clocks go on to 03:00 NZDT.
        const septemberSaturday = { at: at('2026-09-26T00:00:00Z'), zone: 'Pacific/Auckland' };
        expect(nextOccurrence(time(2, 30), septemberSaturday, [0])).toBe(at('2026-09-26T14:30:00Z'));
    });

    it('takes the Wochentag on the day after the change as on any other: Monday 02:30 after the spring night', () => {
        const springSunday = { at: at('2026-03-29T10:00:00Z'), zone: 'Europe/Berlin' };
        expect(nextOccurrence(time(2, 30), springSunday, WERKTAGS)).toBe(at('2026-03-30T00:30:00Z'));
    });
});
