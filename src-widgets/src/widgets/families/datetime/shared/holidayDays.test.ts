/**
 * The Feiertage of a day from both sources (ADR-0139 no. 8, Nachtrag 2026-12-08 no. 3): the Feiertagskalender — entries
 * of the Terminquelle with its `_calName` — and the family's fields, one name a day.
 *
 * @module widgets/families/datetime/shared/holidayDays.test
 */
import { describe, expect, it } from 'vitest';

import type { AllDayAppointment, Appointment } from './appointments';
import { calendarNamesOf, holidayDaysOf, holidayFrom } from './holidayDays';

const day = (iso: string): number => Date.parse(iso) / 86_400_000;

const allDay = (title: string, first: string, last = first, calendar?: string): AllDayAppointment => ({
    title,
    ...(calendar && { calendar }),
    firstDay: day(first),
    lastDay: day(last),
});

const DENTIST: Appointment = {
    title: 'Zahnarzt',
    calendar: 'privat',
    start: Date.parse('2026-09-04T12:30:00Z'),
    end: Date.parse('2026-09-04T13:30:00Z'),
};
const FAIR = allDay('Kirchweih', '2026-09-12', '2026-09-12', 'Feiertage');
const LIST: readonly Appointment[] = [DENTIST, FAIR, allDay('Flohmarkt', '2026-09-06', '2026-09-06', 'privat')];

const named = (holidays: ReadonlyMap<number, string>): Record<string, string> =>
    Object.fromEntries([...holidays].map(([d, name]) => [new Date(d * 86_400_000).toISOString().slice(0, 10), name]));

describe('the Feiertage of the days', () => {
    it('take the entries of the Feiertagskalender out of the Termine and name their days', () => {
        const { termine, holidays } = holidayDaysOf({
            appointments: LIST,
            holidayCalendar: 'Feiertage',
            familyHolidays: [],
            zone: 'Europe/Berlin',
        });

        expect(termine?.map(({ title }) => title)).toEqual(['Zahnarzt', 'Flohmarkt']);
        expect(named(holidays)).toEqual({ '2026-09-12': 'Kirchweih' });
    });

    it('name every day an entry of several days lies on', () => {
        const { holidays } = holidayDaysOf({
            appointments: [allDay('Herbstferien', '2026-10-26', '2026-10-28', 'Feiertage')],
            holidayCalendar: ' Feiertage ',
            familyHolidays: [],
            zone: 'Europe/Berlin',
        });

        expect(named(holidays)).toEqual({
            '2026-10-26': 'Herbstferien',
            '2026-10-27': 'Herbstferien',
            '2026-10-28': 'Herbstferien',
        });
    });

    it('leave every entry a Termin while no Feiertagskalender is named, the list as it is', () => {
        const { termine, holidays } = holidayDaysOf({
            appointments: LIST,
            holidayCalendar: '',
            familyHolidays: [],
            zone: 'Europe/Berlin',
        });

        expect(termine).toBe(LIST);
        expect(holidays.size).toBe(0);
    });

    it.each([undefined, null])('keep a list that is %s as it is', appointments => {
        const { termine, holidays } = holidayDaysOf({
            appointments,
            holidayCalendar: 'Feiertage',
            familyHolidays: [allDay('Tag der Deutschen Einheit', '2026-10-03')],
            zone: 'Europe/Berlin',
        });

        expect(termine).toBe(appointments);
        expect(named(holidays)).toEqual({ '2026-10-03': 'Tag der Deutschen Einheit' });
    });

    it('give one name a day: a day both sources name keeps the one of the fields', () => {
        const { holidays } = holidayDaysOf({
            appointments: [allDay('Kirchweih (Kalender)', '2026-09-12', '2026-09-12', 'Feiertage'), FAIR],
            holidayCalendar: 'Feiertage',
            familyHolidays: [allDay('Kirchweih', '2026-09-12')],
            zone: 'Europe/Berlin',
        });

        expect(named(holidays)).toEqual({ '2026-09-12': 'Kirchweih' });
    });

    it('place a timed entry of the Feiertagskalender in the zone, and on no day without one', () => {
        const late: Appointment = {
            title: 'Lange Nacht',
            calendar: 'Feiertage',
            start: Date.parse('2026-09-11T22:30:00Z'),
            end: Date.parse('2026-09-11T23:30:00Z'),
        };
        const sources = { appointments: [late], holidayCalendar: 'Feiertage', familyHolidays: [] };

        expect(named(holidayDaysOf({ ...sources, zone: 'Europe/Berlin' }).holidays)).toEqual({
            '2026-09-12': 'Lange Nacht',
        });
        expect(named(holidayDaysOf({ ...sources, zone: undefined }).holidays)).toEqual({});
        expect(holidayDaysOf({ ...sources, zone: undefined }).termine).toEqual([]);
    });
});

describe('the Feiertag to show', () => {
    const HOLIDAYS = new Map([
        [day('2026-09-04'), 'Stadtfeiertag'],
        [day('2026-09-12'), 'Kirchweih'],
        [day('2026-10-03'), 'Tag der Deutschen Einheit'],
    ]);

    it("is today's", () => {
        expect(holidayFrom(HOLIDAYS, day('2026-09-04'))).toEqual(allDay('Stadtfeiertag', '2026-09-04'));
    });

    it('is else the next one, whichever source named it first', () => {
        expect(holidayFrom(HOLIDAYS, day('2026-09-05'))).toEqual(allDay('Kirchweih', '2026-09-12'));
        expect(holidayFrom(new Map([...HOLIDAYS].reverse()), day('2026-09-13'))).toEqual(
            allDay('Tag der Deutschen Einheit', '2026-10-03'),
        );
    });

    it('is none once all are over', () => {
        expect(holidayFrom(HOLIDAYS, day('2026-10-04'))).toBeUndefined();
    });
});

describe('the calendar names of a list', () => {
    it('are each name once, in alphabetical order', () => {
        expect(calendarNamesOf([...LIST, FAIR, { ...DENTIST, calendar: undefined }])).toEqual(['Feiertage', 'privat']);
    });

    it('are none without a list', () => {
        expect(calendarNamesOf(undefined)).toEqual([]);
    });
});
