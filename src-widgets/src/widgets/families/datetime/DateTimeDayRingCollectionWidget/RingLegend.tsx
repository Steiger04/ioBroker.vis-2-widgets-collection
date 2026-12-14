/**
 * The Ringlegende below the 24-hour ring: the same appointments as the Terminbögen, each with its Zeitangabe and its
 * title.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingLegend
 * @remarks
 * Drawn as the lines of the ring (`RingLines`): a title gives way, a Zeitangabe never does; it reads as in the
 * Tagesblick. Its first line says when the Terminquelle is unknown or has nothing on today; while it is awaited, the
 * lines stay empty. Its room is that of its lines, whatever the day holds. It reads „now“ by the minute.
 */
import type { ReactElement } from 'react';

import { appointmentCountOf } from '@/widgets/families/datetime/shared/appointmentFields';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { timeFormatOf } from '@/widgets/families/datetime/shared/timeAndDate';
import { whenText } from '@/widgets/families/datetime/shared/whenText';
import { translate } from '@/core/util/translate';
import type { DayRingInput } from './dayRingPlan';
import { ringAppointmentsOf } from './ringAppointments';
import RingLines, { type RingLine } from './RingLines';
import { spokenAppointments } from './ringSpoken';

/** Props of {@link RingLegend}. */
export interface RingLegendProps {
    /** How many lines it has room for. */
    readonly lines: number;
    /** Its Maßstab. */
    readonly scale: number;
    /** Whether the Terminbögen stand: then each arc is read, the ones beyond the lines by their span. */
    readonly arcs: boolean;
    readonly input: DayRingInput;
}

/**
 * The legend.
 *
 * @param props - See {@link RingLegendProps}.
 * @param props.lines - How many lines it has room for.
 * @param props.scale - Its Maßstab.
 * @param props.arcs - Whether the Terminbögen stand.
 * @param props.input - The widget's settings.
 * @returns The legend in the room of its lines.
 */
export default function RingLegend({ lines: room, scale, arcs, input }: RingLegendProps): ReactElement {
    const now = useNow('minute');
    const source = useAppointments();
    const shown = now && ringAppointmentsOf(source, now, appointmentCountOf(input.data.termineAnzahl));
    const format = timeFormatOf(input);
    const lines: readonly RingLine[] =
        !now || !shown
            ? []
            : 'appointments' in shown
              ? shown.appointments.slice(0, room).map(appointment => ({
                    when: whenText(appointment, now, format),
                    title: appointment.title || translate('datetime_termin'),
                }))
              : [{ title: translate('unknown' in shown ? 'datetime_termine_unbekannt' : 'datetime_nichts_geplant') }];

    // Each arc that stands is read: by its line where it has one, else by its span.
    const items = now && shown ? spokenAppointments(shown, now, format, { lines: lines.length, arcs }) : [];

    return (
        <RingLines
            mark="data-datetime-legend"
            room={room}
            scale={scale}
            lines={lines}
            spoken={{ label: translate('datetime_vorlesen_termine'), items }}
        />
    );
}
