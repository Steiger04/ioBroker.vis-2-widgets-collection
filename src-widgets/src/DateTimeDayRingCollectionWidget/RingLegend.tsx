/**
 * The Ringlegende below the 24-hour ring: the same appointments as the Terminbögen, each with its Zeitangabe and its
 * title.
 *
 * @module DateTimeDayRingCollectionWidget/RingLegend
 * @remarks
 * A title gives way, a Zeitangabe never does; it reads as in the Tagesblick. Its first line says when the
 * Terminquelle is unknown or has nothing on today; while it is awaited, the lines stay empty. Its room is that of its
 * lines, whatever the day holds. It reads „now“ by the minute.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { appointmentCountOf } from '../lib/datetime/appointmentFields';
import { useAppointments } from '../lib/datetime/appointmentSource';
import DrawnPart from '../lib/datetime/DrawnPart';
import { useNow } from '../lib/datetime/now';
import { timeFormatOf } from '../lib/datetime/timeAndDate';
import { whenText } from '../lib/datetime/whenText';
import { translate } from '../lib/translate';
import { LEGEND, type DayRingInput } from './dayRingPlan';
import { LABEL_TEXT } from './dayRingTexts';
import { ringAppointmentsOf } from './ringAppointments';
import { spokenAppointments } from './ringSpoken';

/** A line: the Zeitangabe and the title, or a short text alone. */
interface Line {
    readonly when?: string;
    readonly title: string;
}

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
    const lines: readonly Line[] =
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
        <DrawnPart
            value={lines}
            spoken={() =>
                items.length > 0 && (
                    <div
                        role="list"
                        aria-label={translate('datetime_vorlesen_termine')}
                        style={{ lineHeight: `${LEGEND.line * scale}px`, whiteSpace: 'nowrap' }}
                    >
                        {items.map((item, index) => (
                            <div
                                key={index}
                                role="listitem"
                            >
                                {item}
                            </div>
                        ))}
                    </div>
                )
            }
            data-datetime-legend=""
            sx={{
                ...LABEL_TEXT,
                boxSizing: 'border-box',
                height: room * LEGEND.line * scale,
                maxWidth: '100%',
                display: 'grid',
                gridTemplateColumns: 'max-content minmax(0, max-content)',
                gridAutoRows: LEGEND.line * scale,
                alignItems: 'baseline',
                columnGap: `${LEGEND.gap * scale}px`,
                lineHeight: `${LEGEND.line * scale}px`,
                whiteSpace: 'nowrap',
            }}
        >
            {lines.map(({ when, title }, index) => (
                <Box
                    key={index}
                    sx={{ display: 'contents' }}
                >
                    {when && (
                        <>
                            <Typography
                                variant="inherit"
                                component="span"
                                sx={{ fontSize: LEGEND.when * scale }}
                            >
                                {when}
                            </Typography>{' '}
                        </>
                    )}
                    <Typography
                        variant="inherit"
                        component="span"
                        noWrap
                        sx={{ fontSize: LEGEND.title * scale, gridColumn: when ? undefined : '1 / -1' }}
                    >
                        {title}
                    </Typography>
                </Box>
            ))}
        </DrawnPart>
    );
}
