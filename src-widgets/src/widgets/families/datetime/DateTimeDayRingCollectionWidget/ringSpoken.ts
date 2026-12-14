/**
 * What a screen reader reads of the appointments of the 24-hour ring: one item per arc it shows, with the line of the
 * legend where the arc has one, else the span of the arc alone („14:30 bis 15:30“, one without an end its time); the
 * word of the legend where the Terminquelle is unknown or has nothing on today.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringSpoken
 * @remarks
 * The span is that of the arc: cut off at both midnights, by the Stundenformat in the widget's zone. Pure.
 */
import { lacksEnd, type TimedAppointment } from '@/widgets/families/datetime/shared/appointments';
import { calendarDayOf, startOfDay } from '@/widgets/families/datetime/shared/calendarDay';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { formatTimeOfDay, type TimeOfDayFormat } from '@/widgets/families/datetime/shared/timeOfDay';
import { whenText } from '@/widgets/families/datetime/shared/whenText';
import { translate } from '@/core/util/translate';
import type { RingAppointments } from './ringAppointments';

/** What the ring shows of its appointments. */
export interface ShownAppointments {
    /** The lines of the legend that stand. */
    readonly lines: number;
    /** Whether the arcs stand. */
    readonly arcs: boolean;
}

/**
 * The span of an arc in words.
 *
 * @param appointment - One of today's appointments.
 * @param now - The time and the zone of the widget.
 * @param format - How a time is written.
 * @returns „14:30 bis 15:30“; one without an end its time alone.
 */
function spanText(appointment: TimedAppointment, now: Now, format: Omit<TimeOfDayFormat, 'zone'>): string {
    const today = calendarDayOf(now.at, now.zone);
    const timeOf = (at: number): string => formatTimeOfDay(at, { ...format, zone: now.zone });
    const from = timeOf(Math.max(appointment.start, startOfDay(today, now.zone)));
    if (lacksEnd(appointment)) {
        return from;
    }
    return translate(
        'datetime_vorlesen_spanne',
        from,
        timeOf(Math.min(appointment.end, startOfDay(today + 1, now.zone))),
    );
}

/**
 * The items of the list „Termine“.
 *
 * @param appointments - What the ring shows of its Terminquelle; nothing while it is awaited.
 * @param now - The time and the zone of the widget.
 * @param format - How a time is written.
 * @param shown - What stands of the appointments.
 * @param shown.lines - The lines of the legend that stand.
 * @param shown.arcs - Whether the arcs stand.
 * @returns The items; none where nothing stands.
 */
export function spokenAppointments(
    appointments: RingAppointments | undefined,
    now: Now,
    format: Omit<TimeOfDayFormat, 'zone'>,
    { lines, arcs }: ShownAppointments,
): string[] {
    if (!appointments) {
        return [];
    }
    if (!('appointments' in appointments)) {
        // The word stands in the legend alone: no arc says it.
        return lines > 0
            ? [translate('unknown' in appointments ? 'datetime_termine_unbekannt' : 'datetime_nichts_geplant')]
            : [];
    }
    const items = appointments.appointments.slice(0, arcs ? undefined : lines);
    return items.map((appointment, index) =>
        index < lines
            ? [
                  whenText(appointment, now, { ...format, spoken: true }),
                  appointment.title || translate('datetime_termin'),
              ].join(', ')
            : spanText(appointment, now, format),
    );
}
