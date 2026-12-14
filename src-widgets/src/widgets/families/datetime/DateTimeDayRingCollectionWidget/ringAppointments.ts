/**
 * Which appointments the 24-hour ring shows as Terminbögen and in its Ringlegende, and where an arc lies.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringAppointments
 * @remarks
 * Only today's appointments with a time that run or are still to come count: one that runs since yesterday begins
 * at midnight, one that runs into tomorrow ends there. What lasts all day, what comes tomorrow and the Feiertag never
 * do. Bögen and legend show the same, in the order of the Tagesblick (`widgets/families/datetime/shared/upcoming`): what begins today
 * first, then what runs. A Terminquelle nobody wrote for a day says nothing about today (ADR-0130 Nachtrag). Pure.
 */
import { daysOf, lacksEnd, type TimedAppointment } from '@/widgets/families/datetime/shared/appointments';
import type { AppointmentSource } from '@/widgets/families/datetime/shared/appointmentSource';
import { calendarDayOf, startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { isStale, upcomingAppointments } from '@/widgets/families/datetime/shared/upcoming';
import { clockMinutesOf } from './ringAxis';

/** Minutes on a clock in a day. */
const MINUTES_OF_DAY = 24 * 60;

/** What the ring shows of its Terminquelle: the appointments, or why there are none. */
export type RingAppointments =
    | { readonly appointments: readonly TimedAppointment[] }
    /** The list is unreadable, old or missing: „Termine unbekannt“. */
    | { readonly unknown: true }
    /** The list is readable, and nothing is on today: „Heute steht nichts an“. */
    | { readonly nothing: true };

/**
 * What the ring shows of its Terminquelle.
 *
 * @param source - The Terminquelle of the widget.
 * @param source.chosen - Whether a list is chosen.
 * @param source.appointments - Its appointments.
 * @param source.written - When it was last written.
 * @param now - The time and the zone of the widget.
 * @param count - How many appointments it shows at most.
 * @returns The appointments in their order, at most `count`, or why there are none; nothing while no list is chosen
 *   or the list is awaited.
 */
export function ringAppointmentsOf(
    { chosen, appointments, written }: AppointmentSource,
    now: Now,
    count: number,
): RingAppointments | undefined {
    if (!chosen || appointments === undefined) {
        return undefined;
    }
    const today = calendarDayOf(now.at, now.zone);
    const todays = upcomingAppointments(appointments ?? [], now).filter(
        (appointment): appointment is TimedAppointment =>
            'start' in appointment && daysOf(appointment, now.zone).firstDay <= today,
    );
    if (todays.length) {
        return { appointments: todays.slice(0, count) };
    }
    return !appointments || isStale(written, now) ? { unknown: true } : { nothing: true };
}

/** Where an arc lies on the clock, in minutes since midnight. */
export interface ArcSpan {
    readonly from: number;
    /** Where it ends; the same as `from` for one without an end. */
    readonly to: number;
}

/**
 * Where an appointment lies on the ring today: cut off at both midnights, by the clock in the widget's zone.
 *
 * @param appointment - The appointment, one of today's.
 * @param now - The time and the zone of the widget.
 * @param now.at - The time.
 * @param now.zone - The zone.
 * @returns The span; one without an end (`lacksEnd` in `widgets/families/datetime/shared/appointments`) is a dot.
 */
export function arcSpanOf(appointment: TimedAppointment, { at, zone }: Now): ArcSpan {
    const { start, end } = appointment;
    const today = calendarDayOf(at, zone);
    const from = start <= startOfDay(today, zone) ? 0 : clockMinutesOf(start, zone);
    if (lacksEnd(appointment)) {
        return { from, to: from };
    }
    const to = end >= startOfDay(today + 1, zone) ? MINUTES_OF_DAY : clockMinutesOf(end, zone);
    // An hour that is repeated may put the end before the beginning on the clock.
    return { from, to: Math.max(from, to) };
}
