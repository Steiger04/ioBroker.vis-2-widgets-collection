/**
 * The list „Termine“ of the 24-hour ring where it shows its Terminbögen without a legend: unseen, after time, date and
 * sun (`ringSpoken`).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingArcList
 * @remarks
 * It takes no room: it is out of the flow and clipped to nothing, so the arrangement stays as it is drawn. It reads
 * „now“ by the minute, as the arcs do.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { appointmentCountOf } from '@/widgets/families/datetime/shared/appointmentFields';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { timeFormatOf } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import type { DayRingInput } from './dayRingPlan';
import { ringAppointmentsOf } from './ringAppointments';
import { spokenAppointments } from './ringSpoken';

/** Out of the flow and clipped to nothing: read, not seen. */
const UNSEEN = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: '-1px',
    padding: 0,
    border: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
} as const;

/**
 * The list of the arcs.
 *
 * @param props - Component props.
 * @param props.input - The widget's settings.
 * @returns The list; nothing while no arc stands.
 */
export default function RingArcList({ input }: { readonly input: DayRingInput }): ReactElement | null {
    const now = useNow('minute');
    const source = useAppointments();
    const items = now
        ? spokenAppointments(
              ringAppointmentsOf(source, now, appointmentCountOf(input.data.termineAnzahl)),
              now,
              timeFormatOf(input),
              { lines: 0, arcs: true },
          )
        : [];
    if (items.length === 0) {
        return null;
    }
    return (
        <Box
            role="list"
            aria-label={translate('datetime_vorlesen_termine')}
            sx={UNSEEN}
        >
            {items.map((item, index) => (
                <div
                    key={index}
                    role="listitem"
                >
                    {item}
                </div>
            ))}
        </Box>
    );
}
