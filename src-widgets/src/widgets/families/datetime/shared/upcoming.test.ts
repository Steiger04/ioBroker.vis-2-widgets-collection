/**
 * Which appointments are still to come, and in which order.
 *
 * @module widgets/families/datetime/shared/upcoming.test
 */
import { describe, expect, it } from 'vitest';

import { icalTable } from '@/testing/calendarSource';
import { readAppointments, type Appointment } from './appointments';
import { upcomingAppointments } from './upcoming';

const BERLIN = 'Europe/Berlin';

/** The titles of the list of Friday, 4 September 2026, in order. */
const titlesAt = (at: string, zone = BERLIN, serverZone = BERLIN): string[] =>
    upcomingAppointments(readAppointments(icalTable({ today: '2026-09-04', zone: serverZone })) ?? [], {
        at: Date.parse(at),
        zone,
    }).map(({ title }) => title.split(' ')[0]);

const NEXT_DAYS = ['Elternabend', 'Flohmarkt', 'Rufbereitschaft', 'Auto', 'Konzert'];

describe('the appointments that are not over', () => {
    it('begin with what is still to come today; what runs all the time is last', () => {
        expect(titlesAt('2026-09-04T14:05+02:00')).toEqual([
            ...['Zahnarzt', 'Paket', 'Homeoffice', 'Geburtstag'],
            ...NEXT_DAYS,
            'Urlaub',
        ]);
    });

    it.each([
        ['2026-09-04T14:29+02:00', ['Zahnarzt', 'Paket', 'Homeoffice', 'Geburtstag']],
        ['2026-09-04T14:30+02:00', ['Paket', 'Zahnarzt', 'Homeoffice', 'Geburtstag']],
        ['2026-09-04T15:29+02:00', ['Paket', 'Zahnarzt', 'Homeoffice', 'Geburtstag']],
        ['2026-09-04T15:30+02:00', ['Paket', 'Homeoffice', 'Geburtstag']],
        ['2026-09-04T17:00+02:00', ['Paket', 'Geburtstag']],
        // Without an end it lasts a minute.
        ['2026-09-04T18:00+02:00', ['Paket', 'Geburtstag']],
        ['2026-09-04T18:01+02:00', ['Geburtstag']],
        ['2026-09-04T23:59+02:00', ['Geburtstag']],
    ])('change with the minute: today at %s', (at, today) => {
        expect(titlesAt(at)).toEqual([...today, ...NEXT_DAYS, 'Urlaub']);
    });

    it('change with the day at midnight', () => {
        expect(titlesAt('2026-09-05T00:00+02:00')).toEqual([...NEXT_DAYS, 'Urlaub']);
        // On its last day.
        expect(titlesAt('2026-09-07T10:00+02:00')).toEqual(['Urlaub', 'Rufbereitschaft', 'Auto', 'Konzert']);
        expect(titlesAt('2026-09-08T00:00+02:00')).toEqual(['Rufbereitschaft', 'Auto', 'Konzert']);
    });

    it('that last all day keep their day in whatever zone the server and the widget stand', () => {
        const zones = [BERLIN, 'UTC', 'Pacific/Auckland', 'Pacific/Honolulu'];
        for (const serverZone of zones) {
            for (const [zone, offset] of [
                [BERLIN, '+02:00'],
                ['UTC', 'Z'],
                ['Pacific/Auckland', '+12:00'],
                ['Pacific/Honolulu', '-10:00'],
            ]) {
                const on = (time: string): boolean =>
                    titlesAt(`${time}${offset}`, zone, serverZone).includes('Geburtstag');
                expect([on('2026-09-04T00:00'), on('2026-09-04T23:59'), on('2026-09-05T00:00')]).toEqual([
                    true,
                    true,
                    false,
                ]);
            }
        }
    });
});

describe('the order', () => {
    const at = Date.parse('2026-09-04T12:05Z');
    const today = Date.parse('2026-09-04') / 86_400_000;
    const HOUR = 3_600_000;
    const titlesOf = (...list: Appointment[]): string =>
        upcomingAppointments(list, { at, zone: BERLIN })
            .map(({ title }) => title)
            .join(' ');

    it('puts first what ends first today, a whole day after every time', () => {
        expect(
            titlesOf(
                { title: 'day', firstDay: today - 1, lastDay: today },
                { title: 'late', start: at - HOUR, end: at + 4 * HOUR },
                { title: 'soon', start: at - 2 * HOUR, end: at + HOUR },
            ),
        ).toBe('soon late day');
    });

    it('puts the times of a later day before what lasts all of it', () => {
        expect(
            titlesOf(
                { title: 'day2', firstDay: today + 2, lastDay: today + 2 },
                { title: 'day1', firstDay: today + 1, lastDay: today + 5 },
                { title: 'evening1', start: at + 30 * HOUR, end: at + 31 * HOUR },
                { title: 'noon1', start: at + 24 * HOUR, end: at + 25 * HOUR },
            ),
        ).toBe('noon1 evening1 day1 day2');
    });

    it('keeps what lasts all of a day before the midnight after it', () => {
        expect(
            titlesOf(
                // 00:00 in Berlin.
                { title: 'midnight2', start: Date.parse('2026-09-05T22:00Z'), end: Date.parse('2026-09-05T23:00Z') },
                { title: 'day1', firstDay: today + 1, lastDay: today + 1 },
            ),
        ).toBe('day1 midnight2');
    });

    it('counts one with a time that runs for days as well, and one until midnight to today', () => {
        expect(
            titlesOf(
                { title: 'trip', start: at - 30 * HOUR, end: at + 30 * HOUR },
                { title: 'tomorrow', start: at + 24 * HOUR, end: at + 25 * HOUR },
                // Until 24:00 in Berlin.
                { title: 'midnight', start: at - 30 * HOUR, end: Date.parse('2026-09-04T22:00Z') },
            ),
        ).toBe('midnight tomorrow trip');
    });
});
