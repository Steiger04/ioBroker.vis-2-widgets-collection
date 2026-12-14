/**
 * The Feiertage of a widget of the date-and-time family by calendar day, from both sources (ADR-0139 no. 8, Nachtrag
 * 2026-12-08 no. 3): the Feiertagskalender and the family's fields.
 *
 * @module widgets/families/datetime/shared/holidayDays
 * @remarks
 * The Feiertagskalender is a calendar (`_calName`) of the widget's Terminquelle: its entries are Feiertage, no Termine.
 * The family's fields (`widgets/families/datetime/shared/holiday`) name today's and the next one. Both merge, one name a day: the fields
 * first, then the entries in the order of the list. A timed entry lies on the days of the widget's zone, on none
 * without one (ADR-0129); an all-day one by ADR-0130. Kalender and Tagesblick read their Feiertage here; the Tagesring
 * shows no all-day entry, so a holiday calendar never reaches it (Nachtrag 2026-12-08 no. 2). Pure.
 */
import { daysOf, type AllDayAppointment, type Appointment } from './appointments';

/** What the Feiertage follow from. */
export interface HolidaySources {
    /** The entries of the list, read with their calendar names; none while it is awaited, missing or unreadable. */
    readonly appointments: readonly Appointment[] | null | undefined;
    /** The name of the Feiertagskalender as stored; empty: every entry is a Termin. */
    readonly holidayCalendar: string;
    /** The Feiertage of the family's fields: today's and the next one (`holidaysOf`). */
    readonly familyHolidays: readonly AllDayAppointment[];
    /** The zone of the widget; without one a timed entry lies on no day. */
    readonly zone: string | undefined;
}

/** The Termine and the Feiertage of a widget. */
export interface HolidayDays {
    /**
     * The entries that are Termine, in the order of the list: all but the Feiertagskalender's. The list itself while no
     * Feiertagskalender is named, and as it is while it is awaited (`undefined`) or unreadable (`null`).
     */
    readonly termine: readonly Appointment[] | null | undefined;
    /** The name of each day's Feiertag. */
    readonly holidays: ReadonlyMap<number, string>;
}

/**
 * Splits the Feiertage from the Termine and names each day's Feiertag.
 *
 * @param sources - What they follow from.
 * @returns The Termine without the Feiertage, and one name a day.
 */
export function holidayDaysOf(sources: HolidaySources): HolidayDays {
    const { appointments, familyHolidays, zone } = sources;
    const holidayCalendar = sources.holidayCalendar.trim();
    const holidays = new Map<number, string>();
    const nameDay = (day: number, name: string): void => {
        if (name && !holidays.has(day)) {
            holidays.set(day, name);
        }
    };
    for (const holiday of familyHolidays) {
        nameDay(holiday.firstDay, holiday.title);
    }
    if (!appointments || holidayCalendar === '') {
        return { termine: appointments, holidays };
    }
    const termine: Appointment[] = [];
    for (const appointment of appointments) {
        if (appointment.calendar !== holidayCalendar) {
            termine.push(appointment);
        } else if (!('start' in appointment) || zone !== undefined) {
            const { firstDay, lastDay } = daysOf(appointment, zone ?? 'UTC');
            for (let day = firstDay; day <= lastDay; day++) {
                nameDay(day, appointment.title);
            }
        }
    }
    return { termine, holidays };
}

/**
 * The Feiertag to show on a day: today's, else the next one.
 *
 * @param holidays - The name of each day's Feiertag.
 * @param today - Today in the widget's zone.
 * @returns It on its calendar day; nothing if none is today or later.
 */
export function holidayFrom(holidays: ReadonlyMap<number, string>, today: number): AllDayAppointment | undefined {
    let next: number | undefined;
    for (const day of holidays.keys()) {
        if (day >= today && (next === undefined || day < next)) {
            next = day;
        }
    }
    return next === undefined ? undefined : { title: holidays.get(next)!, firstDay: next, lastDay: next };
}

/**
 * The calendar names of a list, for the suggestions of the Feiertagskalender in the panel.
 *
 * @param appointments - The entries of the list, read with their calendar names.
 * @returns Each name once, in alphabetical order.
 */
export const calendarNamesOf = (appointments: readonly Appointment[] | null | undefined): string[] =>
    [...new Set((appointments ?? []).flatMap(({ calendar }) => (calendar ? [calendar] : [])))].sort((a, b) =>
        a.localeCompare(b),
    );
