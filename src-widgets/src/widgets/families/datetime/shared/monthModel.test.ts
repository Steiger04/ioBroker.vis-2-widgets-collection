/**
 * The model of the Monatsblatt (ADR-0135): six weeks from the Wochenbeginn, the ISO week of each row's Monday, and
 * which day is today, foreign or a weekend day.
 *
 * @module widgets/families/datetime/shared/monthModel.test
 */
import { describe, expect, it } from 'vitest';

import { homeMonthOf, monthModel, monthOf } from './monthModel';

/** The calendar day of an ISO date. */
const day = (iso: string): number => Date.parse(iso) / 86_400_000;

/** The ISO date of a calendar day. */
const iso = (counted: number): string => new Date(counted * 86_400_000).toISOString().slice(0, 10);

const SUNDAY = 0;
const MONDAY = 1;

describe('the Monatsblatt model', () => {
    it('lays out six weeks from the Wochenbeginn even where the month needs only four (February 2026, Sunday)', () => {
        const model = monthModel(monthOf(day('2026-02-10')), SUNDAY);

        expect(model.days).toHaveLength(42);
        expect(iso(model.days[0].day)).toBe('2026-02-01');
        expect(iso(model.days[41].day)).toBe('2026-03-14');
        expect(model.days.filter(({ foreign }) => !foreign)).toHaveLength(28);
        expect(model.days[28]).toMatchObject({ date: 1, foreign: true });
    });

    it('starts on the Wochenbeginn before the 1st and fills the sixth row (August 2026, Monday)', () => {
        const model = monthModel(monthOf(day('2026-08-01')), MONDAY);

        expect(iso(model.days[0].day)).toBe('2026-07-27');
        expect(model.days.slice(0, 5).every(({ foreign }) => foreign)).toBe(true);
        expect(model.days[5]).toMatchObject({ date: 1, foreign: false });
        expect(iso(model.days[35].day)).toBe('2026-08-31');
        expect(model.days[35].foreign).toBe(false);
        expect(iso(model.days[41].day)).toBe('2026-09-06');
    });

    it('numbers each row by the ISO week of its Monday, KW 53 of 2026 among them', () => {
        expect(monthModel(monthOf(day('2026-12-01')), MONDAY).weeks).toEqual([49, 50, 51, 52, 53, 1]);
        // From Sunday on, the Monday is the row's second day: Sunday 27 December belongs to the row of KW 53.
        expect(monthModel(monthOf(day('2026-12-01')), SUNDAY).weeks).toEqual([49, 50, 51, 52, 53, 1]);
        expect(monthModel(monthOf(day('2026-02-01')), SUNDAY).weeks).toEqual([6, 7, 8, 9, 10, 11]);
    });

    it('marks Saturday and Sunday as the weekend, whatever the Wochenbeginn', () => {
        const model = monthModel(monthOf(day('2026-08-01')), MONDAY);
        const weekend = model.days.slice(0, 7).map(({ weekend: isWeekend }) => isWeekend);

        expect(weekend).toEqual([false, false, false, false, false, true, true]);
        expect(monthModel(monthOf(day('2026-02-01')), SUNDAY).days[0].weekend).toBe(true);
    });

    it('marks today, also on a foreign day, and no day without a known today', () => {
        const model = monthModel(monthOf(day('2026-09-04')), MONDAY, day('2026-09-04'));
        expect(model.days.filter(({ today }) => today).map(({ day: counted }) => iso(counted))).toEqual(['2026-09-04']);
        expect(monthModel(monthOf(day('2026-08-01')), MONDAY, day('2026-09-04')).days.some(({ today }) => today)).toBe(
            true,
        );
        expect(monthModel(monthOf(day('2026-09-04')), MONDAY).days.some(({ today }) => today)).toBe(false);
    });

    it('counts months on across the turn of the year', () => {
        expect(monthOf(day('2027-01-01')) - monthOf(day('2026-12-31'))).toBe(1);
        expect(iso(monthModel(monthOf(day('2026-12-31')) + 1, MONDAY).days[4].day)).toBe('2027-01-01');
    });
});

describe('the home month of the Monatsblatt', () => {
    const device = day('2026-03-15');

    it("is today's month where today is known, whatever is chosen", () => {
        expect(homeMonthOf({ today: day('2026-09-04'), chosen: day('2026-12-24'), device })).toBe(
            monthOf(day('2026-09-01')),
        );
    });

    it('is the month the type names instead (the pressed end of the Stellfläche)', () => {
        expect(homeMonthOf({ today: day('2026-09-04'), home: day('2027-02-02'), device })).toBe(
            monthOf(day('2027-02-01')),
        );
    });

    it('without a known today is the month of the Wahl, else of the device clock', () => {
        expect(homeMonthOf({ chosen: day('2026-12-24'), device })).toBe(monthOf(day('2026-12-01')));
        expect(homeMonthOf({ device })).toBe(monthOf(day('2026-03-01')));
    });
});
