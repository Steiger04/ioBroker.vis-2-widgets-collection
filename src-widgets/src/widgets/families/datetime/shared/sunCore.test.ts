/**
 * The sun of a calendar day at a place, worked out without React. The times are the USNO's
 * (`widgets/families/datetime/shared/sun.test`).
 *
 * @module widgets/families/datetime/shared/sunCore.test
 */
import { describe, expect, it } from 'vitest';

import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import { keepDaySun } from './sunCore';
import type { GeoPoint } from '@/widgets/families/shared/sun';

const BERLIN: GeoPoint = { latitude: 52.52, longitude: 13.405 };
const TOKYO: GeoPoint = { latitude: 35.68, longitude: 139.69 };
const TROLL: GeoPoint = { latitude: -72.01, longitude: 2.53 };

/** Fr., 4. 9. 2026, 14:05 in Berlin. */
const PRUEFMOMENT = Date.parse('2026-09-04T12:05Z');

/** The times as a clock in a zone shows them, „06:22“. */
const clock = (times: readonly number[], zone: string): string[] =>
    times.map(at => new Date(at).toLocaleTimeString('de-DE', { timeZone: zone, hour: '2-digit', minute: '2-digit' }));

describe('the sun of a day', () => {
    it('rises and sets on the calendar day of the moment in its zone, at the place', () => {
        const { day, now, passed, height } = keepDaySun()({ at: PRUEFMOMENT, zone: 'Europe/Berlin' }, BERLIN);

        expect([day.from, day.to]).toEqual([Date.parse('2026-09-03T22:00Z'), Date.parse('2026-09-04T22:00Z')]);
        expect(clock(day.rises, 'Europe/Berlin')).toEqual(['06:22']);
        expect(clock(day.sets, 'Europe/Berlin')).toEqual(['19:48']);
        expect(day.light).toBe(13 * HOUR + 26 * MINUTE);
        expect(day.place).toBe(BERLIN);
        expect(now).toEqual({ at: PRUEFMOMENT, zone: 'Europe/Berlin' });
        expect(passed).toBeCloseTo((14 * 60 + 5) / (24 * 60), 6);
        // An hour after it culminates at about 13:05 CEST, 44.5° high, the sun stands about 42.8° high.
        expect(height).toBeCloseTo(42.8, 0);
    });

    it('takes the day from the zone and the sun from the place, wherever they lie', () => {
        // 01:30 on 5 September in Berlin is 19:30 on 4 September in New York.
        const { day, passed } = keepDaySun()({ at: Date.parse('2026-09-04T23:30Z'), zone: 'America/New_York' }, BERLIN);

        expect([day.from, day.to]).toEqual([Date.parse('2026-09-04T04:00Z'), Date.parse('2026-09-05T04:00Z')]);
        expect(clock(day.rises, 'Europe/Berlin')).toEqual(['06:22']);
        expect(passed).toBeCloseTo((19 * 60 + 30) / (24 * 60), 6);
    });

    it('stands below the horizon at night', () => {
        const { height } = keepDaySun()({ at: Date.parse('2026-09-04T21:30Z'), zone: 'Europe/Berlin' }, BERLIN);

        expect(height).toBeLessThan(-12);
    });

    it.each([
        ['the midnight sun', '2026-12-21T12:00Z', 24 * HOUR, (height: number) => height > 0],
        ['the polar night', '2026-06-21T12:00Z', 0, (height: number) => height < -0.833],
    ])('neither rises nor sets in %s', (_case, at, light, isUp) => {
        const { day, height } = keepDaySun()({ at: Date.parse(at), zone: 'Antarctica/Troll' }, TROLL);

        expect([day.rises, day.sets, day.light]).toEqual([[], [], light]);
        expect(isUp(height)).toBe(true);
    });

    it('spans the 25 hours of the day the clocks fall back', () => {
        const at = Date.parse('2026-10-25T12:00+01:00');
        const { day, passed } = keepDaySun()({ at, zone: 'Europe/Berlin' }, BERLIN);

        expect(day.to - day.from).toBe(25 * HOUR);
        expect(passed).toBeCloseTo(13 / 25, 6);
    });
});

describe('keeping the sun of a day', () => {
    it('works the daylight out once per place and calendar day', () => {
        const sunAt = keepDaySun();
        const berlin = sunAt({ at: PRUEFMOMENT, zone: 'Europe/Berlin' }, BERLIN);
        const tokyo = sunAt({ at: PRUEFMOMENT, zone: 'Asia/Tokyo' }, TOKYO);

        const later = sunAt({ at: PRUEFMOMENT + MINUTE, zone: 'Europe/Berlin' }, BERLIN);
        expect(later.day).toBe(berlin.day);
        expect(later.passed).toBeGreaterThan(berlin.passed);
        expect(sunAt({ at: PRUEFMOMENT + MINUTE, zone: 'Asia/Tokyo' }, TOKYO).day).toBe(tokyo.day);
    });

    it('works it out again for the next day and for another place', () => {
        const sunAt = keepDaySun();
        const { day } = sunAt({ at: PRUEFMOMENT, zone: 'Europe/Berlin' }, BERLIN);

        const next = sunAt({ at: PRUEFMOMENT + 24 * HOUR, zone: 'Europe/Berlin' }, BERLIN).day;
        expect(next).not.toBe(day);
        expect(next.from).toBe(day.to);
        const elsewhere = sunAt({ at: PRUEFMOMENT, zone: 'Europe/Berlin' }, TOKYO).day;
        expect([elsewhere.from, elsewhere.place]).toEqual([day.from, TOKYO]);
        expect(elsewhere.rises).not.toEqual(day.rises);
    });
});
