/**
 * Which appointments a widget of the date-and-time family shows next (ADR-0130).
 *
 * @module widgets/families/datetime/shared/upcoming
 * @remarks
 * What is still to come today stands first: whoever sees one line only must not miss it for a duty that is
 * already running. Pure.
 */
import { daysOf, type Appointment } from './appointments';
import { calendarDayOf, startOfDay } from './calendarDay';
import { DAY } from '@/widgets/families/shared/durations';
import type { Now } from '@/widgets/families/shared/now';

/** A list nobody has written for so long says nothing about today, in ms. */
const STALE = DAY;

/**
 * Whether a list in which nothing is to come no longer says so.
 *
 * @param written - When it was last written, in ms.
 * @param now - The time of the widget.
 * @returns Whether it is too old.
 */
export const isStale = (written: number | undefined, now: Now): boolean =>
    written === undefined || now.at - written >= STALE;

/**
 * Where an appointment stands in the order: its group, and the moment that counts within it.
 *
 * @returns Both, or nothing for one that is over.
 */
function placeOf(appointment: Appointment, { at, zone }: Now, today: number): [number, number] | undefined {
    const { firstDay, lastDay } = daysOf(appointment, zone);
    const timed = 'start' in appointment;
    if (timed ? appointment.end <= at : lastDay < today) {
        return undefined;
    }
    if (firstDay > today) {
        // What lasts all day follows the times of its day, and nothing of the next one comes before it.
        return [3, timed ? appointment.start : startOfDay(firstDay + 1, zone) - 1];
    }
    if (timed && appointment.start > at) {
        return [1, appointment.start];
    }
    return [firstDay < today && lastDay > today ? 4 : 2, timed ? appointment.end : startOfDay(lastDay + 1, zone)];
}

/**
 * The appointments that are not over yet: what begins today, what ends today or lasts all of it, the next
 * days one by one, and last what runs on past today.
 *
 * @param appointments - Those of the Terminquelle.
 * @param now - The time and the zone of the widget.
 * @returns The appointments in that order.
 */
export function upcomingAppointments(appointments: readonly Appointment[], now: Now): Appointment[] {
    const today = calendarDayOf(now.at, now.zone);
    return appointments
        .flatMap(appointment => {
            const place = placeOf(appointment, now, today);
            return place ? [{ appointment, place }] : [];
        })
        .sort(({ place: a }, { place: b }) => a[0] - b[0] || a[1] - b[1])
        .map(({ appointment }) => appointment);
}
