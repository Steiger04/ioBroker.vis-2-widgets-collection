/**
 * Reads the list of a Terminquelle (ADR-0130): what ical writes, or a script in the same form.
 *
 * @module widgets/families/datetime/shared/appointments
 * @remarks
 * Delivers every entry one can read, also what is over: each type chooses for itself
 * (`widgets/families/datetime/shared/upcoming`). `event` and `_date` are enough, `_end` and `_allDay` may be missing.
 *
 * An appointment that lasts all day lies on calendar days, not at moments. ical writes the midnight of its
 * server, and the day follows from that value alone (`dayMeantBy` in `widgets/families/datetime/shared/calendarDay`). Never turn
 * this into a conversion to the zone of the device or the widget: the appointment would move by a day as soon as
 * the zones differ. Pure.
 */
import { calendarDayOf, dayMeantBy } from './calendarDay';
import { MINUTE } from '@/widgets/families/shared/durations';

/** An appointment with a time. */
export interface TimedAppointment {
    /** Empty if it has none. */
    readonly title: string;
    /** The name of its calendar (`_calName`), where the list was read with them and names one. */
    readonly calendar?: string;
    /** When it begins, in ms. */
    readonly start: number;
    /** When it is over, in ms. */
    readonly end: number;
}

/** An appointment that lasts all day, on calendar days (`widgets/families/datetime/shared/calendarDay`). */
export interface AllDayAppointment {
    /** Empty if it has none. */
    readonly title: string;
    /** The name of its calendar (`_calName`), where the list was read with them and names one. */
    readonly calendar?: string;
    readonly firstDay: number;
    readonly lastDay: number;
}

/** A Termin. */
export type Appointment = TimedAppointment | AllDayAppointment;

/**
 * Whether an appointment with a time has no end: read without one, it lasts a minute (see `readAppointments`), so
 * one that does last a minute is taken for one without an end.
 *
 * @param appointment - The appointment.
 * @param appointment.start - When it begins.
 * @param appointment.end - When it is over.
 * @returns Whether it only begins.
 */
export const lacksEnd = ({ start, end }: TimedAppointment): boolean => end - start <= MINUTE;

/** A date, alone or with a time and its zone: without one each device would take it for another moment. */
const MOMENT = /^\d{4}-\d\d-\d\d(T.+(Z|[+-]\d\d:?\d\d))?$/;

/** The moment a text names, in ms. */
function momentOf(value: unknown): number | undefined {
    const at = typeof value === 'string' && MOMENT.test(value) ? Date.parse(value) : NaN;
    return Number.isNaN(at) ? undefined : at;
}

/**
 * The calendar days an appointment lies on.
 *
 * @param appointment - The appointment.
 * @param zone - The IANA name of the zone; only one with a time depends on it.
 * @returns The first and the last day.
 */
export const daysOf = (appointment: Appointment, zone: string): Pick<AllDayAppointment, 'firstDay' | 'lastDay'> =>
    'start' in appointment
        ? {
              firstDay: calendarDayOf(appointment.start, zone),
              // One that ends at midnight does not reach into the next day.
              lastDay: calendarDayOf(appointment.end - 1, zone),
          }
        : appointment;

/** How a list is read. */
export interface ListReading {
    /** Whether each appointment keeps the name of its calendar (`_calName`): the Kalender's Feiertagskalender. */
    readonly calendars?: boolean;
}

/** Reads an entry of the list. */
function appointmentOf(entry: unknown, { calendars = false }: ListReading = {}): Appointment | undefined {
    const { event, _date, _end, _allDay, _calName } = (entry ?? {}) as Readonly<Record<string, unknown>>;
    const start = momentOf(_date);
    if (start === undefined) {
        return undefined;
    }
    const title = typeof event === 'string' ? event.trim() : '';
    const end = momentOf(_end) ?? start;
    const calendar = calendars && typeof _calName === 'string' && _calName.trim() ? { calendar: _calName.trim() } : {};
    if (_allDay === true || !(_date as string).includes('T')) {
        const firstDay = dayMeantBy(start);
        // The end is the midnight after the last day.
        return { title, ...calendar, firstDay, lastDay: Math.max(firstDay, dayMeantBy(end) - 1) };
    }
    return { title, ...calendar, start, end: Math.max(end, start + MINUTE) };
}

/** The entries of a list; nothing if it is none. */
function entriesOf(value: unknown): unknown[] | undefined {
    try {
        const entries: unknown = JSON.parse(value as string);
        return Array.isArray(entries) ? entries : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Reads a list.
 *
 * @param value - The value of the data point.
 * @param reading - How it is read; without the names of the calendars by default.
 * @returns The appointments in the order of the list; nothing if it is none, or if not one entry can be read.
 */
export function readAppointments(value: unknown, reading: ListReading = {}): Appointment[] | undefined {
    const entries = entriesOf(value);
    const appointments = entries?.flatMap(entry => appointmentOf(entry, reading) ?? []);
    return entries?.length && !appointments?.length ? undefined : appointments;
}

/**
 * How many entries of a list {@link readAppointments} leaves out.
 *
 * @param value - The value of the data point.
 * @returns The number; nothing if it is no list.
 */
export const unreadableEntries = (value: unknown): number | undefined =>
    entriesOf(value)?.filter(entry => !appointmentOf(entry)).length;
