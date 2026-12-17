import { describe, expect, it } from 'vitest';

import { sunHeight } from '@/widgets/families/shared/sun';
import { dayPhaseOf, phaseVariables } from './dayPhase';

/** An invented address in the middle of Germany. */
const HERE = { latitude: 51, longitude: 10 };
const phaseAt = (time: string): string => dayPhaseOf(sunHeight(Date.parse(time), HERE));

describe('the light outside follows the sun at the location', () => {
    it.each([
        // 21 June: sunrise about 05:05, sunset about 21:40 CEST.
        ['2026-06-21T13:00:00+02:00', 'day'],
        ['2026-06-21T21:40:00+02:00', 'evening'],
        ['2026-06-22T00:30:00+02:00', 'night'],
        // 21 December: sunrise about 08:20, sunset about 16:15 CET.
        ['2026-12-21T12:00:00+01:00', 'day'],
        ['2026-12-21T16:15:00+01:00', 'evening'],
        ['2026-12-21T08:20:00+01:00', 'evening'],
        ['2026-12-21T18:00:00+01:00', 'night'],
    ])('%s is %s', (time, phase) => {
        expect(phaseAt(time)).toBe(phase);
    });

    it('is a neutral day without a location', () => {
        expect(dayPhaseOf(undefined)).toBe('day');
    });

    it('lets a lamp be seen as soon as it is no longer day', () => {
        expect((['day', 'evening', 'night'] as const).map(phase => phaseVariables(phase))).toMatchObject([
            { '--house-dark': 0 },
            { '--house-dark': 1 },
            { '--house-dark': 1 },
        ]);
    });
});
