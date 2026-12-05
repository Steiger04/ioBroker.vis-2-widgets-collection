/**
 * The next appointments in the Tagesblick, and below them the holiday.
 *
 * @module DateTimeDayViewCollectionWidget/AppointmentList
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import type { Appointment } from '../lib/datetime/appointments';
import { useAppointments, type AppointmentSource } from '../lib/datetime/appointmentSource';
import { holidayOf } from '../lib/datetime/holiday';
import { useNow, type Now } from '../lib/datetime/now';
import { upcomingAppointments } from '../lib/datetime/upcoming';
import { whenText } from '../lib/datetime/whenText';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { LIST, LIST_TEXT, appointmentCount, listLines } from './appointmentsNeed';

import type { DayViewSettings, PartProps } from './dayViewPart';

/** A list nobody has written for so long says nothing about today, in ms. */
const STALE = 24 * 3_600_000;

/** A line: the Zeitangabe and the title, or a short text alone. */
interface Line {
    readonly when?: string;
    readonly title: string;
}

/** The lines of the list; none for what is awaited. */
function linesOf(source: AppointmentSource, now: Now, settings: DayViewSettings): readonly Line[] {
    const { chosen, appointments, written, holidayChosen, holiday } = source;
    const lineOf = (appointment: Appointment): Line => ({
        when: whenText(appointment, now, { lang: settings.lang, hours: settings.data.stundenformat }),
        title: appointment.title || translate('datetime_termin'),
    });
    const nextHoliday = holiday && holidayOf(holiday, now);
    const lastLine = nextHoliday ? [lineOf(nextHoliday)] : [];
    const upcoming = upcomingAppointments(appointments ?? [], now).slice(0, appointmentCount(settings));
    if (upcoming.length || !chosen || appointments === undefined) {
        return [...upcoming.map(lineOf), ...lastLine];
    }
    const known = appointments && written !== undefined && now.at - written < STALE;
    if (!known) {
        return [{ title: translate('datetime_termine_unbekannt') }, ...lastLine];
    }
    const isHolidayAwaited = holidayChosen && !holiday;
    return nextHoliday || isHolidayAwaited ? lastLine : [{ title: translate('datetime_nichts_geplant') }];
}

/**
 * The appointments and the holiday, each with when it is; a title gives way, a Zeitangabe never does.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The list; nothing while neither is set up, or without room.
 */
export default function AppointmentList({ scale, input }: PartProps): ReactElement | null {
    const now = useNow('minute');
    const source = useAppointments();
    const { line } = useNeutralColors();
    const count = listLines(input);
    if (!count) {
        return null;
    }
    const lines = now ? linesOf(source, now, input).slice(0, count) : [];

    return (
        <Box
            data-datetime-appointments=""
            sx={{
                ...LIST_TEXT,
                boxSizing: 'border-box',
                height: (LIST.above + count * LIST.line) * scale,
                pt: `${LIST.above * scale - 1}px`,
                borderTop: `1px solid ${line}`,
                display: 'grid',
                gridTemplateColumns: 'max-content minmax(0, 1fr)',
                gridAutoRows: LIST.line * scale,
                alignItems: 'baseline',
                columnGap: `${LIST.gap * scale}px`,
                lineHeight: `${LIST.line * scale}px`,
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
                                sx={{ fontSize: LIST.when * scale }}
                            >
                                {when}
                            </Typography>{' '}
                        </>
                    )}
                    <Typography
                        variant="inherit"
                        component="span"
                        noWrap
                        sx={{ fontSize: LIST.title * scale, gridColumn: when ? undefined : '1 / -1' }}
                    >
                        {title}
                    </Typography>
                </Box>
            ))}
        </Box>
    );
}
