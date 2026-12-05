/**
 * The next appointments in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/AppointmentList
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useAppointments, type AppointmentSource } from '../lib/datetime/appointmentSource';
import { useNow, type Now } from '../lib/datetime/now';
import { upcomingAppointments } from '../lib/datetime/upcoming';
import { whenText } from '../lib/datetime/whenText';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { LIST, LIST_TEXT, appointmentLines } from './appointmentsNeed';

import type { DayViewSettings, PartProps } from './dayViewPart';

/** A list nobody has written for so long says nothing about today, in ms. */
const STALE = 24 * 3_600_000;

/** A line: the Zeitangabe and the title, or a short text alone. */
interface Line {
    readonly when?: string;
    readonly title: string;
}

/** The lines of the list; none while it is awaited. */
function linesOf(
    { appointments, written }: AppointmentSource,
    now: Now,
    { data, lang }: DayViewSettings,
): readonly Line[] {
    if (appointments === undefined) {
        return [];
    }
    const upcoming = upcomingAppointments(appointments ?? [], now);
    if (upcoming.length) {
        return upcoming.map(appointment => ({
            when: whenText(appointment, now, { lang, hours: data.stundenformat }),
            title: appointment.title || translate('datetime_termin'),
        }));
    }
    const known = appointments && written !== undefined && now.at - written < STALE;
    return [{ title: translate(known ? 'datetime_nichts_geplant' : 'datetime_termine_unbekannt') }];
}

/**
 * The appointments, each with when it is; a title gives way, a Zeitangabe never does.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The list; nothing without a Terminquelle or without room.
 */
export default function AppointmentList({ scale, input }: PartProps): ReactElement | null {
    const now = useNow('minute');
    const source = useAppointments();
    const { line } = useNeutralColors();
    const count = appointmentLines(input);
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
