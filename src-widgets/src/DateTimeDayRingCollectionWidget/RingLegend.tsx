/**
 * The Ringlegende below the 24-hour ring: the same appointments as the Terminbögen, each with its Zeitangabe and its
 * title.
 *
 * @module DateTimeDayRingCollectionWidget/RingLegend
 * @remarks
 * A title gives way, a Zeitangabe never does; one without an end keeps its time („18:00“) in the minute it lasts,
 * where the Tagesblick says until when. Its first line says when the Terminquelle is unknown or has nothing on
 * today; while it is awaited, the lines stay empty. Its room is that of its lines, whatever the day holds. It reads
 * „now“ by the minute.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { appointmentCountOf } from '../lib/datetime/appointmentFields';
import { useAppointments } from '../lib/datetime/appointmentSource';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { TimedAppointment } from '../lib/datetime/appointments';
import { MINUTE } from '../lib/datetime/durations';
import { useNow, type Now } from '../lib/datetime/now';
import { timeFormatOf } from '../lib/datetime/timeAndDate';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import { whenText, type WhenFormat } from '../lib/datetime/whenText';
import { translate } from '../lib/translate';
import { LEGEND, type DayRingInput } from './dayRingPlan';
import { LABEL_TEXT } from './dayRingTexts';
import { ringAppointmentsOf } from './ringAppointments';

/** A line: the Zeitangabe and the title, or a short text alone. */
interface Line {
    readonly when?: string;
    /** The Zeitangabe as it is read aloud. */
    readonly spokenWhen?: string;
    readonly title: string;
}

/**
 * The Zeitangabe of one of today's appointments.
 *
 * @param appointment - The appointment.
 * @param now - The time and the zone of the widget.
 * @param format - How it is written.
 * @returns The text: one without an end (it lasts a minute, `lib/datetime/appointments`) has begun only in that minute
 *   and keeps its time, any other as in the Tagesblick.
 */
const whenOf = (appointment: TimedAppointment, now: Now, format: WhenFormat): string =>
    appointment.end - appointment.start <= MINUTE && appointment.start <= now.at
        ? formatTimeOfDay(appointment.start, { ...format, zone: now.zone })
        : whenText(appointment, now, format);

/** Props of {@link RingLegend}. */
export interface RingLegendProps {
    /** How many lines it has room for. */
    readonly lines: number;
    /** Its Maßstab. */
    readonly scale: number;
    readonly input: DayRingInput;
}

/**
 * The legend.
 *
 * @param props - See {@link RingLegendProps}.
 * @param props.lines - How many lines it has room for.
 * @param props.scale - Its Maßstab.
 * @param props.input - The widget's settings.
 * @returns The legend in the room of its lines.
 */
export default function RingLegend({ lines: room, scale, input }: RingLegendProps): ReactElement {
    const now = useNow('minute');
    const source = useAppointments();
    const shown = now && ringAppointmentsOf(source, now, appointmentCountOf(input.data.termineAnzahl));
    const format = timeFormatOf(input);
    const lines: readonly Line[] =
        !now || !shown
            ? []
            : 'appointments' in shown
              ? shown.appointments.slice(0, room).map(appointment => ({
                    when: whenOf(appointment, now, format),
                    spokenWhen: whenOf(appointment, now, { ...format, spoken: true }),
                    title: appointment.title || translate('datetime_termin'),
                }))
              : [{ title: translate('unknown' in shown ? 'datetime_termine_unbekannt' : 'datetime_nichts_geplant') }];

    return (
        <DrawnPart
            value={lines}
            spoken={shownLines =>
                shownLines.length > 0 && (
                    <div
                        role="list"
                        aria-label={translate('datetime_vorlesen_termine')}
                        style={{ lineHeight: `${LEGEND.line * scale}px`, whiteSpace: 'nowrap' }}
                    >
                        {shownLines.map(({ spokenWhen, title }, index) => (
                            <div
                                key={index}
                                role="listitem"
                            >
                                {[spokenWhen, title].filter(Boolean).join(', ')}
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
