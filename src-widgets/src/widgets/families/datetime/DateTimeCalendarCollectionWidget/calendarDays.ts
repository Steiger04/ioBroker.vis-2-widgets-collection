/**
 * What the Kalender knows of each day (ADR-0139): its Termine, its Feiertag, and the Reichweite of the list.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarDays
 * @remarks
 * Every Termin the list holds lies on every calendar day it covers — a timed one in the zone of the widget, an
 * all-day one by ADR-0130 —, also what is over: the widget lets nothing expire by itself (no. 1). Entries of the
 * Feiertagskalender are no Termine here: they name their days as Feiertage (no. 8), merged with the family's fields,
 * one name a day (`widgets/families/datetime/shared/holidayDays`, shared with the Tagesblick). The Reichweite reaches from today (or the list's earliest day) to the last day an entry lies on,
 * the Feiertagskalender's included (no. 7). Pure.
 */
import { daysOf, type AllDayAppointment, type Appointment } from '@/widgets/families/datetime/shared/appointments';
import { holidayDaysOf } from '@/widgets/families/datetime/shared/holidayDays';

/** A stretch of calendar days, both ends included. */
export interface DayStretch {
    readonly first: number;
    readonly last: number;
}

/** What the Kalender knows of its days. */
export interface CalendarDays {
    /** The Termine of each day that has any: all-day ones first, then by their beginning. */
    readonly termine: ReadonlyMap<number, readonly Appointment[]>;
    /** The name of each day's Feiertag. */
    readonly holidays: ReadonlyMap<number, string>;
    /** The days the list is known to cover; none while it is not read, unreadable or stale. */
    readonly reach?: DayStretch;
}

/** What the days follow from. */
export interface CalendarDaySources {
    /** The entries of the list; none while it is awaited, missing or unreadable. */
    readonly appointments: readonly Appointment[] | null | undefined;
    /** Whether the list is too old to say what it lacks (ADR-0130 Nachtrag no. 2). */
    readonly stale: boolean;
    /** The zone of the widget; without one a timed entry lies on no day. */
    readonly zone: string | undefined;
    /** Today in that zone; none while it is not known. */
    readonly today: number | undefined;
    /** The name of the Feiertagskalender; empty: every entry is a Termin. */
    readonly holidayCalendar: string;
    /** The Feiertage of the family's fields: today's and the next one. */
    readonly familyHolidays: readonly AllDayAppointment[];
}

/** The days an entry lies on; none for a timed one without a zone. */
const stretchOf = (appointment: Appointment, zone: string | undefined): DayStretch | undefined => {
    if ('start' in appointment && zone === undefined) {
        return undefined;
    }
    const { firstDay, lastDay } = daysOf(appointment, zone ?? 'UTC');
    return { first: firstDay, last: lastDay };
};

/** Where an appointment stands among those of a day: all-day ones first, then by beginning. */
const orderOf = (appointment: Appointment): number => ('start' in appointment ? appointment.start : -Infinity);

/**
 * What the Kalender knows of its days.
 *
 * @param sources - What they follow from.
 * @returns The Termine and the Feiertage by day, and the Reichweite.
 */
export function calendarDaysOf(sources: CalendarDaySources): CalendarDays {
    const { appointments, stale, zone, today, holidayCalendar, familyHolidays } = sources;
    const termine = new Map<number, Appointment[]>();
    const split = holidayDaysOf({ appointments, holidayCalendar, familyHolidays, zone });
    let reach: DayStretch | undefined;
    // The Feiertagskalender's entries count for the Reichweite too.
    for (const appointment of appointments ?? []) {
        const stretch = stretchOf(appointment, zone);
        if (stretch) {
            reach = reach
                ? { first: Math.min(reach.first, stretch.first), last: Math.max(reach.last, stretch.last) }
                : stretch;
        }
    }
    for (const appointment of split.termine ?? []) {
        const stretch = stretchOf(appointment, zone);
        if (!stretch) {
            continue;
        }
        for (let day = stretch.first; day <= stretch.last; day++) {
            termine.set(day, [...(termine.get(day) ?? []), appointment]);
        }
    }
    for (const [day, ofDay] of termine) {
        termine.set(
            day,
            [...ofDay].sort((a, b) => orderOf(a) - orderOf(b)),
        );
    }
    const known = appointments && !stale;
    const withToday =
        today === undefined
            ? reach
            : { first: Math.min(reach?.first ?? today, today), last: Math.max(reach?.last ?? today, today) };
    return { termine, holidays: split.holidays, reach: known ? withToday : undefined };
}
