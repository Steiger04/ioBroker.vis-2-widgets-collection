/**
 * The Mondtage of the Kalender: the moon of a day at 21:00 on the clock of the Zone des Widgets — also on a day whose
 * clocks are turned between 21:00 and midnight.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/moonDays.test
 * @remarks
 * Chile turns its clocks back at midnight: on 4 April 2026, Santiago's 24:00 at −03:00 becomes 23:00 at −04:00, so
 * that day's 21:00 lies four hours, not three, before the next day starts.
 */
import { describe, expect, it } from 'vitest';

import { dayOfDate } from '@/widgets/families/datetime/shared/calendarDay';
import { moonPhase } from '@/widgets/families/datetime/shared/moon';
import { moonDaysIn } from './moonDays';

const dayOf = (iso: string): number => dayOfDate(Date.parse(`${iso}T00:00:00Z`));

describe('the moon of a day', () => {
    it.each([
        ['an ordinary day', 'Europe/Berlin', '2026-09-04', '2026-09-04T21:00:00+02:00'],
        ['the day the clocks go back at midnight', 'America/Santiago', '2026-04-04', '2026-04-04T21:00:00-03:00'],
        ['the day after', 'America/Santiago', '2026-04-05', '2026-04-05T21:00:00-04:00'],
    ])('is its phase at 21:00 in the zone on %s', (_case, zone, iso, evening) => {
        expect(moonDaysIn(zone).of(dayOf(iso)).phase).toBe(moonPhase(Date.parse(evening)));
    });
});
