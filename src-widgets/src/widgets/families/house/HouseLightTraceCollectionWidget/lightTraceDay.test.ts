/**
 * The day behind the lanes: its sky and its hours.
 */
import { describe, expect, it } from 'vitest';

import { solidRatio } from '@/core/theme/contrast';
import { DAY, HOUR } from '@/widgets/families/shared/durations';

import { hourMarks, skyStops } from './lightTraceDay';

const BERLIN = { latitude: 52.52, longitude: 13.405 };
/** The day up to a moment. */
const dayTo = (moment: string): { start: number; end: number } => {
    const end = Date.parse(moment);
    return { start: end - DAY, end };
};
/** The marks as text and hours after the start. */
const marks = (moment: string, zone = 'Europe/Berlin', lang = 'de'): [string, number][] => {
    const day = dayTo(moment);
    return hourMarks(day, zone, lang).map(({ at, text }) => [text, (at - day.start) / HOUR]);
};

describe('the hours of the day', () => {
    it('stand at every sixth hour of the clock, across midnight', () => {
        expect(marks('2026-11-03T22:40:00+01:00')).toEqual([
            ['00', 4 / 3],
            ['06', 22 / 3],
            ['12', 40 / 3],
            ['18', 58 / 3],
        ]);
        expect(marks('2026-11-03T12:00:00+01:00').at(0)).toEqual(['12', 0]);
    });

    it('stand where the clock shows them while it is changed', () => {
        // 25 October 2026: the hour from 2 to 3 comes twice. 29 March: it is missing.
        expect(marks('2026-10-25T12:00:00+01:00')).toEqual([
            ['18', 5],
            ['00', 11],
            ['06', 18],
            ['12', 24],
        ]);
        expect(marks('2026-03-29T12:00:00+02:00')).toEqual([
            ['12', 1],
            ['18', 7],
            ['00', 13],
            ['06', 18],
            ['12', 24],
        ]);
    });

    it('are those of the zone, also of one half an hour off, and of the language', () => {
        expect(marks('2026-11-03T18:00:00+05:30', 'Asia/Kolkata').map(([, hour]) => hour)).toEqual([0, 6, 12, 18, 24]);
        expect(marks('2026-11-03T22:40:00+01:00', 'Europe/Berlin', 'en').map(([text]) => text)).toEqual([
            '12 AM',
            '6 AM',
            '12 PM',
            '6 PM',
        ]);
    });
});

describe('the sky of the day', () => {
    it('is dark at night and light by day, where the house stands', () => {
        const stops = skyStops(dayTo('2026-07-04T00:00:00+02:00'), BERLIN);
        const white = stops.map(color => solidRatio('#ffffff', color)!);

        // Midnight, noon.
        expect(white[0]).toBeGreaterThan(white[Math.floor(stops.length / 2)]);
    });

    it('lets everything white on it be read at any height of the sun', () => {
        for (const moment of ['2026-07-04T00:00:00+02:00', '2026-12-21T00:00:00+01:00']) {
            for (const color of [...skyStops(dayTo(moment), BERLIN), ...skyStops(dayTo(moment), undefined)]) {
                expect(solidRatio('#ffffff', color)).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('is one colour without a location: no day is made up', () => {
        expect(new Set(skyStops(dayTo('2026-07-04T00:00:00+02:00'), undefined)).size).toBe(1);
    });
});
