/**
 * Reading the list of a Terminquelle: what ical 1.21.2 writes, as its source code has it, and what a script
 * may.
 *
 * @module widgets/families/datetime/shared/appointments.test
 */
import { describe, expect, it } from 'vitest';

import { icalTable } from '@/testing/calendarSource';
import { readAppointments } from './appointments';

const listOf = (...entries: unknown[]): string => JSON.stringify(entries);

/** A calendar day as the family counts it. */
const day = (date: string): number => Date.parse(date) / 86_400_000;

describe('an appointment', () => {
    it('with a time lies at its moments', () => {
        const entry = { event: 'Zahnarzt', _date: '2026-12-08T13:30:00.000Z', _end: '2026-12-08T14:30:00.000Z' };

        expect(readAppointments(listOf({ ...entry, _allDay: false, location: 'Praxis' }))).toEqual([
            {
                title: 'Zahnarzt',
                start: Date.parse('2026-12-08T13:30Z'),
                end: Date.parse('2026-12-08T14:30Z'),
            },
        ]);
    });

    // As research of the adapter derived them: the process in Berlin, in Berlin for three days, in UTC.
    it.each([
        ['2026-12-24T23:00:00.000Z', '2026-12-25T23:00:00.000Z', '2026-12-25', '2026-12-25'],
        ['2026-12-23T23:00:00.000Z', '2026-12-26T23:00:00.000Z', '2026-12-24', '2026-12-26'],
        ['2026-12-25T00:00:00.000Z', '2026-12-26T00:00:00.000Z', '2026-12-25', '2026-12-25'],
    ])('from %s to %s that lasts all day lies on %s to %s', (_date, _end, first, last) => {
        expect(readAppointments(listOf({ event: 'Weihnachten', _date, _end, _allDay: true }))).toEqual([
            { title: 'Weihnachten', firstDay: day(first), lastDay: day(last) },
        ]);
    });

    it.each(['Europe/Berlin', 'UTC', 'Pacific/Auckland', 'Pacific/Honolulu', 'Pacific/Chatham', 'Asia/Kolkata'])(
        'keeps its days with the server in %s, also when the clocks change',
        zone => {
            for (const today of ['2026-03-29', '2026-04-05', '2026-09-04', '2026-09-27', '2026-10-25', '2027-01-01']) {
                const holiday = readAppointments(icalTable({ today, zone }))?.find(
                    ({ title }) => title === 'Urlaub Anna',
                );

                expect(holiday, today).toEqual({
                    title: 'Urlaub Anna',
                    firstDay: day(today) - 2,
                    lastDay: day(today) + 3,
                });
            }
        },
    );

    it('without an end lasts a minute, or the day', () => {
        const start = Date.parse('2026-12-08T13:30Z');
        const _date = new Date(start).toISOString();

        expect(readAppointments(listOf({ event: 'a', _date }, { event: 'b', _date, _end: _date }))).toEqual([
            { title: 'a', start, end: start + 60_000 },
            { title: 'b', start, end: start + 60_000 },
        ]);
        expect(readAppointments(listOf({ event: 'c', _date: '2026-12-07T23:00:00.000Z', _allDay: true }))).toEqual([
            { title: 'c', firstDay: day('2026-12-08'), lastDay: day('2026-12-08') },
        ]);
    });

    it('may be given as a mere date, and then lasts all day', () => {
        expect(readAppointments(listOf({ event: 'a', _date: '2026-12-08' }))).toEqual([
            { title: 'a', firstDay: day('2026-12-08'), lastDay: day('2026-12-08') },
        ]);
    });

    it('may have no title', () => {
        const _date = '2026-12-08';

        expect(readAppointments(listOf({ _date }, { _date, event: ' ' }, { _date, event: {} }))).toEqual(
            Array(3).fill(expect.objectContaining({ title: '' })),
        );
    });
});

describe('a list', () => {
    it('is read whole, also what is over', () => {
        const titles = readAppointments(icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }))?.map(
            ({ title }) => title,
        );

        expect(titles).toHaveLength(11);
        expect(titles).toContain('Frühstück mit Jan');
    });

    it('may be empty', () => {
        expect(readAppointments('[]')).toEqual([]);
    });

    it('leaves out what cannot be read', () => {
        const unreadable = [null, 'x', {}, { _date: null }, { _date: 'x' }, { _date: 0 }, { _date: '05.01.2027' }];

        expect(readAppointments(listOf(...unreadable, { event: 'a', _date: '2026-12-08' }))).toHaveLength(1);
        // It names no moment: each device would take it for another.
        expect(readAppointments(listOf({ event: 'a', _date: '2026-12-08T14:30:00' }))).toBeUndefined();
    });

    it.each([undefined, null, '', 'undefined', '{"event":', '{}', '7', 7, true, listOf({}), listOf(null, 'x')])(
        'is none when it is %s',
        value => {
            expect(readAppointments(value)).toBeUndefined();
        },
    );
});
