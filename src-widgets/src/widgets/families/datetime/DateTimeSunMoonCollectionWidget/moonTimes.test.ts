/**
 * Moonrise and moonset against the United States Naval Observatory (USNO): „Complete Sun and Moon Data for One Day“,
 * https://aa.usno.navy.mil/api/rstt/oneday?date=…&coords=…&tz=…&dst=false, with the offset of the zone on that day,
 * read on 11 December 2026 — every day of January and June 2026. „up“ and „down“ are USNO's „Object continuously
 * above/below the Horizon“.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/moonTimes.test
 */
import { describe, expect, it } from 'vitest';

import { calendarDayOf, startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { moonPosition } from '@/widgets/families/datetime/shared/moonPosition';
import { moonTimesOf, moonTimesOn } from './moonTimes';

const PLACES = {
    Berlin: { latitude: 52.52, longitude: 13.405, zone: 'Europe/Berlin' },
    Sydney: { latitude: -33.87, longitude: 151.21, zone: 'Australia/Sydney' },
    Tromsø: { latitude: 69.65, longitude: 18.96, zone: 'Europe/Oslo' },
} as const;

const USNO = {
    Berlin: [
        '01-01 S06:39 R13:22',
        '01-02 S07:57 R14:22',
        '01-03 S08:54 R15:43',
        '01-04 S09:31 R17:15',
        '01-05 S09:55 R18:46',
        '01-06 S10:12 R20:13',
        '01-07 S10:24 R21:35',
        '01-08 S10:35 R22:52',
        '01-09 S10:44',
        '01-10 R00:07 S10:54',
        '01-11 R01:21 S11:05',
        '01-12 R02:35 S11:18',
        '01-13 R03:50 S11:36',
        '01-14 R05:03 S12:01',
        '01-15 R06:12 S12:36',
        '01-16 R07:10 S13:25',
        '01-17 R07:55 S14:29',
        '01-18 R08:28 S15:43',
        '01-19 R08:51 S17:03',
        '01-20 R09:08 S18:24',
        '01-21 R09:21 S19:44',
        '01-22 R09:32 S21:05',
        '01-23 R09:42 S22:25',
        '01-24 R09:52 S23:49',
        '01-25 R10:05',
        '01-26 S01:15 R10:20',
        '01-27 S02:46 R10:41',
        '01-28 S04:16 R11:14',
        '01-29 S05:38 R12:03',
        '01-30 S06:43 R13:13',
        '01-31 S07:27 R14:40',
        '06-01 S04:43 R23:12',
        '06-02 S05:34 R23:54',
        '06-03 S06:37',
        '06-04 R00:25 S07:48',
        '06-05 R00:47 S09:04',
        '06-06 R01:03 S10:20',
        '06-07 R01:16 S11:37',
        '06-08 R01:27 S12:54',
        '06-09 R01:38 S14:14',
        '06-10 R01:49 S15:37',
        '06-11 R02:01 S17:05',
        '06-12 R02:18 S18:38',
        '06-13 R02:41 S20:13',
        '06-14 R03:16 S21:38',
        '06-15 R04:10 S22:44',
        '06-16 R05:26 S23:28',
        '06-17 R06:57 S23:56',
        '06-18 R08:30',
        '06-19 S00:15 R10:00',
        '06-20 S00:29 R11:24',
        '06-21 S00:41 R12:43',
        '06-22 S00:51 R14:00',
        '06-23 S01:01 R15:15',
        '06-24 S01:12 R16:31',
        '06-25 S01:26 R17:46',
        '06-26 S01:44 R19:00',
        '06-27 S02:08 R20:09',
        '06-28 S02:42 R21:08',
        '06-29 S03:28 R21:54',
        '06-30 S04:28 R22:28',
    ],
    Sydney: [
        '01-01 S02:52 R18:08',
        '01-02 S03:48 R19:19',
        '01-03 S04:54 R20:21',
        '01-04 S06:07 R21:12',
        '01-05 S07:21 R21:53',
        '01-06 S08:33 R22:27',
        '01-07 S09:40 R22:56',
        '01-08 S10:43 R23:22',
        '01-09 S11:43 R23:47',
        '01-10 S12:42',
        '01-11 R00:12 S13:39',
        '01-12 R00:39 S14:37',
        '01-13 R01:08 S15:36',
        '01-14 R01:42 S16:35',
        '01-15 R02:21 S17:32',
        '01-16 R03:07 S18:26',
        '01-17 R03:59 S19:16',
        '01-18 R04:57 S19:59',
        '01-19 R05:58 S20:37',
        '01-20 R07:02 S21:10',
        '01-21 R08:05 S21:40',
        '01-22 R09:07 S22:07',
        '01-23 R10:10 S22:33',
        '01-24 R11:13 S23:01',
        '01-25 R12:18 S23:31',
        '01-26 R13:27',
        '01-27 S00:05 R14:38',
        '01-28 S00:45 R15:50',
        '01-29 S01:35 R17:01',
        '01-30 S02:35 R18:05',
        '01-31 S03:43 R19:00',
        '06-01 S07:37 R17:13',
        '06-02 S08:30 R18:05',
        '06-03 S09:17 R19:01',
        '06-04 S09:59 R20:00',
        '06-05 S10:35 R21:00',
        '06-06 S11:06 R22:00',
        '06-07 S11:35 R23:00',
        '06-08 S12:01',
        '06-09 R00:01 S12:28',
        '06-10 R01:03 S12:55',
        '06-11 R02:09 S13:25',
        '06-12 R03:18 S14:01',
        '06-13 R04:32 S14:44',
        '06-14 R05:49 S15:36',
        '06-15 R07:03 S16:40',
        '06-16 R08:09 S17:53',
        '06-17 R09:05 S19:08',
        '06-18 R09:50 S20:22',
        '06-19 R10:26 S21:32',
        '06-20 R10:57 S22:37',
        '06-21 R11:25 S23:39',
        '06-22 R11:51',
        '06-23 S00:39 R12:17',
        '06-24 S01:38 R12:44',
        '06-25 S02:37 R13:13',
        '06-26 S03:36 R13:47',
        '06-27 S04:35 R14:25',
        '06-28 S05:32 R15:10',
        '06-29 S06:26 R16:00',
        '06-30 S07:15 R16:56',
    ],
    Tromsø: [
        '01-01 up',
        '01-02 up',
        '01-03 up',
        '01-04 up',
        '01-05 S12:22 R15:43',
        '01-06 S11:22 R18:29',
        '01-07 S10:49 R20:38',
        '01-08 S10:24 R22:35',
        '01-09 S10:00',
        '01-10 R00:28 S09:34',
        '01-11 R02:28 S09:02',
        '01-12 R04:55 S08:05',
        '01-13 down',
        '01-14 down',
        '01-15 down',
        '01-16 down',
        '01-17 down',
        '01-18 down',
        '01-19 down',
        '01-20 R10:55 S16:00',
        '01-21 R10:13 S18:18',
        '01-22 R09:44 S20:22',
        '01-23 R09:18 S22:24',
        '01-24 R08:53',
        '01-25 S00:33 R08:22',
        '01-26 S03:07 R07:32',
        '01-27 up',
        '01-28 up',
        '01-29 up',
        '01-30 up',
        '01-31 up',
        '06-01 down',
        '06-02 down',
        '06-03 down',
        '06-04 down',
        '06-05 down',
        '06-06 R02:49 S07:58',
        '06-07 R02:09 S10:09',
        '06-08 R01:42 S12:08',
        '06-09 R01:18 S14:08',
        '06-10 R00:53 S16:15',
        '06-11 R00:24 S18:48 R23:39',
        '06-12 up',
        '06-13 up',
        '06-14 up',
        '06-15 up',
        '06-16 up',
        '06-17 up',
        '06-18 S03:07 R04:42',
        '06-19 S01:38 R08:02',
        '06-20 S01:03 R10:18',
        '06-21 S00:37 R12:18',
        '06-22 S00:14 R14:13 S23:49',
        '06-23 R16:12 S23:20',
        '06-24 R18:31 S22:32',
        '06-25 down',
        '06-26 down',
        '06-27 down',
        '06-28 down',
        '06-29 down',
        '06-30 down',
    ],
} as const;

/** The minutes after midnight of the times of one kind, „R“ or „S“. */
const minutesOf = (events: readonly string[], kind: string): number[] =>
    events
        .filter(event => event.startsWith(kind))
        .map(event => Number(event.slice(1, 3)) * 60 + Number(event.slice(4)));

describe('moonrise and moonset', () => {
    const days = Object.entries(USNO).flatMap(([place, rows]) =>
        rows.map((row): [keyof typeof PLACES, string, string[]] => {
            const [date, ...events] = row.split(' ');
            return [place as keyof typeof PLACES, date, events];
        }),
    );

    it.each(days)('in %s on %s are USNO’s, each to three minutes', (place, date, events) => {
        const { zone } = PLACES[place];
        const day = calendarDayOf(Date.parse(`2026-${date}T12:00Z`), zone);
        const start = startOfDay(day, zone);
        const own = moonTimesOf(start, startOfDay(day + 1, zone), PLACES[place]);

        for (const [times, kind] of [
            [own.rises, 'R'],
            [own.sets, 'S'],
        ] as const) {
            const theirs = minutesOf(events, kind);
            expect(times).toHaveLength(theirs.length);
            times.forEach((at, index) =>
                expect(Math.abs((at - start) / MINUTE - theirs[index])).toBeLessThanOrEqual(3),
            );
        }
        expect(own.allDay).toBe(events[0] === 'up' || events[0] === 'down' ? events[0] : undefined);
    });

    it('lie where the upper edge of the moon crosses the horizon, lifted by the air', () => {
        const { zone } = PLACES.Berlin;
        const day = calendarDayOf(Date.parse('2026-06-10T12:00Z'), zone);
        const { rises, sets } = moonTimesOf(startOfDay(day, zone), startOfDay(day + 1, zone), PLACES.Berlin);

        // Its centre about a quarter of a degree below the edge, the edge 34′ below the horizon.
        for (const at of [rises[0], sets[0]]) {
            expect(Math.abs(moonPosition(at, PLACES.Berlin).height + 0.83)).toBeLessThan(0.15);
        }
    });
});

describe('the moon of a calendar day', () => {
    it('rises and sets on the day of the moment in its zone, at the place', () => {
        // 19:30 on 10 June in New York: its day runs from 04:00 UTC on 10 June to 04:00 UTC on 11 June. In it the moon
        // sets over Berlin at 15:37 CEST and rises at 02:01 CEST on 11 June; it rose at 01:49 CEST, before that day.
        const own = moonTimesOn({ at: Date.parse('2026-06-10T23:30Z'), zone: 'America/New_York' }, PLACES.Berlin);
        const off = (at: number, theirs: string): number => Math.abs(at - Date.parse(theirs)) / MINUTE;

        expect(own.rises).toHaveLength(1);
        expect(own.sets).toHaveLength(1);
        expect(off(own.rises[0], '2026-06-11T00:01Z')).toBeLessThanOrEqual(3);
        expect(off(own.sets[0], '2026-06-10T13:37Z')).toBeLessThanOrEqual(3);
    });
});
