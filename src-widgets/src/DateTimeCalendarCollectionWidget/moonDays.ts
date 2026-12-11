/**
 * The Mondtage of the Kalender (ADR-0145 no. 5): the moon of a day at 21:00 in the Zone des Widgets, and the main phase
 * that falls on it.
 *
 * @module DateTimeCalendarCollectionWidget/moonDays
 * @remarks
 * A day's main phase is the moment after Meeus (`lib/datetime/moonPhases`) placed on its calendar day in the zone: the
 * cell that stands out and the Tagesdetails read the same moment, so they never name different days. Pure; what is
 * worked out is kept per day and per month.
 */
import { calendarDayOf, startOfDay } from '../lib/datetime/calendarDay';
import { HOUR } from '../lib/datetime/durations';
import { moonPhase } from '../lib/datetime/moon';
import { firstDayOf, monthOf, type Month } from '../lib/datetime/monthModel';
import { mainPhasesFrom, type MainPhase } from '../lib/datetime/moonPhases';

/** The moon of a day. */
export interface MoonDay {
    /** Its phase at 21:00, 0 the new moon, 0.5 the full moon. */
    readonly phase: number;
    /** The main phase that falls on the day; none on most days. */
    readonly main?: MainPhase;
}

/** The Mondtage in a zone. */
export interface MoonDays {
    /**
     * The moon of a day.
     *
     * @param day - The calendar day.
     * @returns Its phase at 21:00 and its main phase.
     */
    readonly of: (day: number) => MoonDay;
}

/** The evening a day's moon is drawn at: 21:00, three hours before the next day starts. */
const BEFORE_MIDNIGHT = 3 * HOUR;

/** More main phases than fall in any month from its first day on: six quarters are 44 days. */
const MAINS_PER_MONTH = 6;

/**
 * The Mondtage in a zone.
 *
 * @param zone - The IANA name of the Zone des Widgets.
 * @returns The moon of each day, worked out once.
 */
export function moonDaysIn(zone: string): MoonDays {
    const days = new Map<number, MoonDay>();
    const months = new Map<Month, Map<number, MainPhase>>();

    /** The main phases of a month by the day they fall on. */
    const mainsOf = (month: Month): Map<number, MainPhase> => {
        let mains = months.get(month);
        if (!mains) {
            const end = firstDayOf(month + 1);
            mains = new Map();
            for (const main of mainPhasesFrom(startOfDay(firstDayOf(month), zone), MAINS_PER_MONTH)) {
                const day = calendarDayOf(main.at, zone);
                if (day < end) {
                    mains.set(day, main);
                }
            }
            months.set(month, mains);
        }
        return mains;
    };

    return {
        of: day => {
            let moon = days.get(day);
            if (!moon) {
                const main = mainsOf(monthOf(day)).get(day);
                moon = {
                    phase: moonPhase(startOfDay(day + 1, zone) - BEFORE_MIDNIGHT),
                    ...(main && { main }),
                };
                days.set(day, moon);
            }
            return moon;
        },
    };
}
