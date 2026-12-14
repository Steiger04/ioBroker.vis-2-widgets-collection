/**
 * The Terminbögen of the 24-hour ring: today's appointments on a lane around the ring.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/AppointmentArcs
 * @remarks
 * Each is an arc from its beginning to its end with a dot at the beginning; one without an end is the dot alone.
 * Arcs that overlap lie on top of each other. Drawn in the Werttext (`currentColor`: the widget's text colour, else
 * the frame's), which keeps
 * 3:1 for a graphic on the card. It reads „now“ by the minute: an appointment goes on the change of the minute it
 * ends. Without a time, while the list is awaited, and when it shows nothing, the lane stays empty, without a sign.
 * Nothing to tap.
 */
import type { ReactElement } from 'react';

import { appointmentCountOf } from '@/widgets/families/datetime/shared/appointmentFields';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { useOwnTextColour } from '@/widgets/families/datetime/shared/ownTextColour';
import type { DayRingData } from './dayRingFields';
import { arcSpanOf, ringAppointmentsOf } from './ringAppointments';
import { angleOfClock } from './ringAxis';

/** Props of {@link AppointmentArcs}. */
export interface AppointmentArcsProps {
    /** The diameter of the ring with its lane. */
    readonly outer: number;
    /** The width of the lane, the dot's diameter. */
    readonly lane: number;
    readonly data: DayRingData;
}

/** Minutes on a clock in a day. */
const MINUTES_OF_DAY = 24 * 60;

/**
 * The arcs.
 *
 * @param props - See {@link AppointmentArcsProps}.
 * @param props.outer - The diameter of the ring with its lane.
 * @param props.lane - The width of the lane.
 * @param props.data - The widget's data.
 * @returns The arcs, as large as the ring with its lane; nothing without one to draw.
 */
export default function AppointmentArcs({ outer, lane, data }: AppointmentArcsProps): ReactElement | null {
    const now = useNow('minute');
    const source = useAppointments();
    const color = useOwnTextColour();
    const shown = now && ringAppointmentsOf(source, now, appointmentCountOf(data.termineAnzahl));
    if (!now || !shown || !('appointments' in shown)) {
        return null;
    }
    const middle = outer / 2;
    const radius = middle - lane / 2;
    const pointAt = (minutes: number): string => {
        const angle = (angleOfClock(minutes) * Math.PI) / 180;
        return `${middle + radius * Math.sin(angle)} ${middle - radius * Math.cos(angle)}`;
    };
    /** The line from one time to another, clockwise; the whole day as two halves. */
    const lineOf = (from: number, to: number): string => {
        const arc = (until: number, large: boolean): string =>
            `A ${radius} ${radius} 0 ${large ? 1 : 0} 1 ${pointAt(until)}`;
        return to - from >= MINUTES_OF_DAY
            ? `M ${pointAt(from)} ${arc(from + MINUTES_OF_DAY / 2, false)} ${arc(from, false)}`
            : `M ${pointAt(from)} ${arc(to, to - from > MINUTES_OF_DAY / 2)}`;
    };

    return (
        <svg
            width={outer}
            height={outer}
            viewBox={`0 0 ${outer} ${outer}`}
            aria-hidden
            style={{ position: 'absolute', inset: 0, overflow: 'visible', ...(color && { color }) }}
        >
            {shown.appointments.map((appointment, index) => {
                const { from, to } = arcSpanOf(appointment, now);
                const [x, y] = pointAt(from).split(' ');
                return (
                    <g
                        key={index}
                        data-datetime-arc=""
                        fill="currentColor"
                        stroke="currentColor"
                    >
                        {to > from && (
                            <path
                                d={lineOf(from, to)}
                                fill="none"
                                strokeWidth={Math.max(1, lane / 2)}
                                strokeLinecap="round"
                            />
                        )}
                        <circle
                            cx={x}
                            cy={y}
                            r={lane / 2}
                            stroke="none"
                        />
                    </g>
                );
            })}
        </svg>
    );
}
