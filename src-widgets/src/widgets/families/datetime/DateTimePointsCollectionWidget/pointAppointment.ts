/**
 * An entry of the Zeitpunkte that reads a list of Termine: the one it shows at a „now“, the next whose title holds the
 * Suchwort (ADR-0131 Nachtrag „a Termin from a list“).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointAppointment
 * @remarks
 * The list is the family's (`widgets/families/datetime/shared/appointments`, ADR-0130), and so is the order: the first of what is not over
 * yet (`widgets/families/datetime/shared/upcoming`), as the Tagesblick shows it first. Which one that is changes with the time alone, so
 * the entry's reading keeps the list, and {@link currentPoint} turns it into what its row shows:
 * - ahead: its beginning as a moment, or the first day of one that lasts all day — „heute“ on that day;
 * - begun, and not over: it is running, until its end; one without an end only for the minute it begins in;
 * - none to come: empty — but unknown once nobody has written the list for a day (ADR-0130 Nachtrag no. 2).
 *
 * It changes only with the minute, as everywhere in the family, so it is worked out once per reading and minute: value,
 * name, Unterzeile and order ask for it on every beat. Pure, but for that memory.
 */
import { lacksEnd, type Appointment } from '@/widgets/families/datetime/shared/appointments';
import { calendarDayOf, startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { Moment, Now } from '@/widgets/families/datetime/shared/now';
import { isStale, upcomingAppointments } from '@/widgets/families/datetime/shared/upcoming';
import type { PointReading } from './pointReading';

/** What an entry that reads a list has read. */
export type ListedPoint = Extract<PointReading, { readonly kind: 'termine' }>;

/** What a row shows at a „now“: never a list any more. */
export type CurrentReading = Exclude<PointReading, ListedPoint>;

/** What an entry shows at a „now“, and the title of the Termin it shows, if any. */
interface CurrentPoint {
    readonly reading: Reported<CurrentReading>;
    readonly title?: string;
}

/**
 * What a Termin that is not over shows.
 *
 * @param appointment - The Termin.
 * @param now - The widget's „now“ at the start of its minute.
 * @returns The Bezugspunkt ahead, or that it is running.
 */
function pointOf(appointment: Appointment, now: Now): CurrentReading {
    if ('start' in appointment) {
        const { start, end } = appointment;
        return start > now.at
            ? { kind: 'moment', at: start }
            : { kind: 'laeuft', since: start, until: lacksEnd(appointment) ? undefined : { kind: 'moment', at: end } };
    }
    const { firstDay, lastDay } = appointment;
    return firstDay >= calendarDayOf(now.at, now.zone)
        ? { kind: 'day', day: firstDay }
        : { kind: 'laeuft', since: startOfDay(firstDay, now.zone), until: { kind: 'day', day: lastDay } };
}

/** The next Termin of a list at a „now“ by the minute. */
function nextOf(list: ListedPoint, now: Now): CurrentPoint {
    const [next] = upcomingAppointments(list.appointments, now);
    if (next) {
        return { reading: pointOf(next, now), title: next.title };
    }
    return { reading: isStale(list.written, now) ? null : { kind: 'leer' } };
}

/** What a list last showed: for which minute and zone. */
const known = new WeakMap<ListedPoint, Now & { readonly point: CurrentPoint }>();

/**
 * What an entry shows at a „now“: of a list its next Termin, else what it reads.
 *
 * @param reading - What the entry reads.
 * @param now - The widget's time and zone. Which Termin comes next is the zone's: a list waits with it, and is unknown
 *   without it.
 * @returns What it shows, and the title of its Termin.
 */
export function currentPoint(reading: Reported<PointReading>, now: Reported<Moment>): CurrentPoint {
    if (reading?.kind !== 'termine') {
        return { reading };
    }
    if (!now || typeof now.zone !== 'string') {
        return { reading: now ? (now.zone as undefined | null) : now };
    }
    const at = Math.floor(now.at / MINUTE) * MINUTE;
    const last = known.get(reading);
    if (last && last.at === at && last.zone === now.zone) {
        return last.point;
    }
    const point = nextOf(reading, { at, zone: now.zone });
    known.set(reading, { at, zone: now.zone, point });
    return point;
}
