/**
 * The Lichtphasen of a day (ADR-0145 no. 4). The limits are the spec's; where the blue hour meets the nautical
 * twilight, at −6°, they are checked against the civil twilight of the United States Naval Observatory (USNO):
 * „Complete Sun and Moon Data for One Day“, https://aa.usno.navy.mil/api/rstt/oneday?date=…&coords=…&tz=…&dst=false,
 * read on 11 December 2026.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/lightPhases.test
 */
import { describe, expect, it } from 'vitest';

import { calendarDayOf, startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { lightPhaseOf, lightPhasesOf, type LightPhase } from './lightPhases';
import { sunHeight } from '@/widgets/families/datetime/shared/sun';

const PLACES = {
    Berlin: { latitude: 52.52, longitude: 13.405, zone: 'Europe/Berlin' },
    Sydney: { latitude: -33.87, longitude: 151.21, zone: 'Australia/Sydney' },
    Tromsø: { latitude: 69.65, longitude: 18.96, zone: 'Europe/Oslo' },
} as const;

/** The limits between the phases, in degrees of sun height, from the day down to the night. */
const LIMITS: readonly [LightPhase, number][] = [
    ['day', 6],
    ['goldenHour', -4],
    ['blueHour', -6],
    ['nauticalTwilight', -12],
    ['astronomicalTwilight', -18],
];
const ORDER: readonly LightPhase[] = [...LIMITS.map(([phase]) => phase), 'night'];

/** The day of a date in the zone of a place. */
function dayOf(place: keyof typeof PLACES, date: string): { from: number; to: number } {
    const { zone } = PLACES[place];
    const day = calendarDayOf(Date.parse(`${date}T12:00Z`), zone);
    return { from: startOfDay(day, zone), to: startOfDay(day + 1, zone) };
}

describe('the Lichtphase of a sun height', () => {
    it.each([
        [45, 'day'],
        [6, 'day'],
        [5.9, 'goldenHour'],
        [0, 'goldenHour'],
        [-4, 'goldenHour'],
        [-4.1, 'blueHour'],
        [-6, 'blueHour'],
        [-6.1, 'nauticalTwilight'],
        [-12, 'nauticalTwilight'],
        [-12.1, 'astronomicalTwilight'],
        [-18, 'astronomicalTwilight'],
        [-18.1, 'night'],
        [-60, 'night'],
    ] as const)('at %s° is %s: a limit belongs to the brighter phase', (height, phase) => {
        expect(lightPhaseOf(height)).toBe(phase);
    });
});

describe('the Lichtphasen of a day', () => {
    it.each([
        // Midsummer in Berlin: the sun stays above −14°, the night never comes.
        [
            'Berlin',
            '2026-06-21',
            'astronomicalTwilight',
            [
                'nauticalTwilight',
                'blueHour',
                'goldenHour',
                'day',
                'goldenHour',
                'blueHour',
                'nauticalTwilight',
                'astronomicalTwilight',
            ],
            ['03:53', '22:23'],
        ],
        [
            'Berlin',
            '2026-01-15',
            'night',
            [
                'astronomicalTwilight',
                'nauticalTwilight',
                'blueHour',
                'goldenHour',
                'day',
                'goldenHour',
                'blueHour',
                'nauticalTwilight',
                'astronomicalTwilight',
                'night',
            ],
            ['07:30', '17:02'],
        ],
        [
            'Sydney',
            '2026-06-21',
            'night',
            [
                'astronomicalTwilight',
                'nauticalTwilight',
                'blueHour',
                'goldenHour',
                'day',
                'goldenHour',
                'blueHour',
                'nauticalTwilight',
                'astronomicalTwilight',
                'night',
            ],
            ['06:32', '17:22'],
        ],
        // The sun stays below the horizon, at noon not even 6° up: no day.
        [
            'Tromsø',
            '2026-01-15',
            'night',
            [
                'astronomicalTwilight',
                'nauticalTwilight',
                'blueHour',
                'goldenHour',
                'blueHour',
                'nauticalTwilight',
                'astronomicalTwilight',
                'night',
            ],
            ['08:57', '14:51'],
        ],
        // The midnight sun, 3° up at midnight: the golden hour reaches over midnight, the day lies in between.
        ['Tromsø', '2026-06-21', 'goldenHour', ['day', 'goldenHour'], []],
    ] as const)('in %s on %s start in %s and change in order', (place, date, first, phases, civil) => {
        const { from, to } = dayOf(place, date);
        const own = lightPhasesOf(from, to, PLACES[place]);

        expect(own.first).toBe(first);
        expect(own.changes.map(({ phase }) => phase)).toEqual(phases);
        // The blue hour begins and ends where USNO's civil twilight does.
        const civilTimes = own.changes
            .filter(({ phase }, index, all) => {
                const before = index ? all[index - 1].phase : own.first;
                return [before, phase].sort().join() === ['blueHour', 'nauticalTwilight'].sort().join();
            })
            .map(({ at }) => (at - from) / MINUTE);
        expect(civilTimes).toHaveLength(civil.length);
        civilTimes.forEach((minute, index) => {
            const [hours, minutes] = civil[index].split(':').map(Number);
            expect(Math.abs(minute - (hours * 60 + minutes))).toBeLessThanOrEqual(2);
        });
    });

    it.each([
        ['Berlin', '2026-01-15'],
        ['Sydney', '2026-06-21'],
        ['Tromsø', '2026-01-15'],
    ] as const)('in %s on %s change where the sun crosses a limit, within the day', (place, date) => {
        const { from, to } = dayOf(place, date);
        const { first, changes } = lightPhasesOf(from, to, PLACES[place]);

        let before = first;
        for (const { at, phase } of changes) {
            expect(at).toBeGreaterThanOrEqual(from);
            expect(at).toBeLessThan(to);
            // Neighbours, and the limit between them where the change lies.
            expect(Math.abs(ORDER.indexOf(phase) - ORDER.indexOf(before))).toBe(1);
            const limit = LIMITS[Math.min(ORDER.indexOf(phase), ORDER.indexOf(before))][1];
            expect(Math.abs(sunHeight(at, PLACES[place]) - limit)).toBeLessThan(0.25);
            before = phase;
        }
    });
});
