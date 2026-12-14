/**
 * The next appointments in the Tagesblick, and below them the holiday.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/AppointmentList
 * @remarks
 * The holiday is today's, else the next one of the family's fields and of the Feiertagskalender, whose entries are no
 * appointments here (`widgets/families/datetime/shared/holidayDays`, ADR-0139 Nachtrag 2026-12-08).
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import type { Appointment } from '@/widgets/families/datetime/shared/appointments';
import { useAppointments, type AppointmentSource } from '@/widgets/families/datetime/shared/appointmentSource';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { holidaysOf } from '@/widgets/families/datetime/shared/holiday';
import { holidayDaysOf, holidayFrom } from '@/widgets/families/datetime/shared/holidayDays';
import { useNow, type Now } from '@/widgets/families/datetime/shared/now';
import { timeFormatOf } from '@/widgets/families/datetime/shared/timeAndDate';
import { isStale, upcomingAppointments } from '@/widgets/families/datetime/shared/upcoming';
import { whenText } from '@/widgets/families/datetime/shared/whenText';
import { translate } from '@/core/util/translate';
import { LIST, appointmentCount, appointmentsNeed } from './appointmentsNeed';
import { LINE_TEXT, type DayViewSettings, type PartProps } from './dayViewPart';
import { useRuleColor } from './ruleColor';

/** A line: the Zeitangabe and the title, or a short text alone. */
interface Line {
    readonly when?: string;
    /** The Zeitangabe as it is read aloud. */
    readonly spokenWhen?: string;
    readonly title: string;
}

/** The lines of the list; none while the appointments are awaited: the holiday would move when they arrive. */
function linesOf(source: AppointmentSource, now: Now, settings: DayViewSettings): readonly Line[] {
    const { chosen, written, holidayChosen, holiday } = source;
    const { termine: appointments, holidays } = holidayDaysOf({
        appointments: source.appointments,
        holidayCalendar: settings.data.feiertagskalender,
        familyHolidays: holiday ? holidaysOf(holiday, now) : [],
        zone: now.zone,
    });
    if (chosen && appointments === undefined) {
        return [];
    }
    const format = timeFormatOf(settings);
    const lineOf = (appointment: Appointment): Line => ({
        when: whenText(appointment, now, format),
        spokenWhen: whenText(appointment, now, { ...format, spoken: true }),
        title: appointment.title || translate('datetime_termin'),
    });
    const nextHoliday = holidayFrom(holidays, calendarDayOf(now.at, now.zone));
    const lastLine = nextHoliday ? [lineOf(nextHoliday)] : [];
    const upcoming = upcomingAppointments(appointments ?? [], now).slice(0, appointmentCount(settings));
    if (upcoming.length || !chosen) {
        return [...upcoming.map(lineOf), ...lastLine];
    }
    if (!appointments || isStale(written, now)) {
        return [{ title: translate('datetime_termine_unbekannt') }, ...lastLine];
    }
    const isHolidayAwaited = holidayChosen && !holiday;
    return nextHoliday || isHolidayAwaited ? lastLine : [{ title: translate('datetime_nichts_geplant') }];
}

/**
 * The appointments and the holiday, each with when it is; a title gives way, a Zeitangabe never does.
 *
 * @param part - See {@link PartProps}.
 * @returns The list; nothing while neither is set up, or without room.
 */
export default function AppointmentList(part: PartProps): ReactElement | null {
    const { scale, shown, input, below } = part;
    const now = useNow('minute');
    const source = useAppointments();
    const line = useRuleColor();
    const room = appointmentsNeed(part);
    if (!room) {
        return null;
    }
    const lines = now ? linesOf(source, now, input).slice(0, shown.lines) : [];

    return (
        <DrawnPart
            value={lines}
            spoken={shownLines =>
                shownLines.length > 0 && (
                    <div
                        role="list"
                        aria-label={translate('datetime_vorlesen_termine')}
                        style={{
                            lineHeight: `${LIST.line * scale}px`,
                            whiteSpace: 'nowrap',
                            paddingTop: below ? LIST.above * scale : 0,
                        }}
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
            data-datetime-appointments=""
            sx={{
                ...LINE_TEXT,
                boxSizing: 'border-box',
                height: room.height,
                ...(below && { pt: `${LIST.above * scale - 1}px`, borderTop: `1px solid ${line}` }),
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
        </DrawnPart>
    );
}
