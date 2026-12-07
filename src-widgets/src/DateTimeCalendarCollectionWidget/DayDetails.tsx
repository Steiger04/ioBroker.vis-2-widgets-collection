/**
 * The Tagesdetails of the Kalender (ADR-0139 no. 2): a head line with the Blicktag in words, its Feiertag and, where
 * the rows do not hold them, the number of its Termine; below it room for `termineAnzahl` rows, reserved on every
 * day.
 *
 * @module DateTimeCalendarCollectionWidget/DayDetails
 * @remarks
 * A row is its Zeitangabe and its title: the title gives way, the Zeitangabe never does. What is over stands in the
 * label colour of the Neutralstufe. An empty day says „Nichts geplant“ within the Reichweite of the list and „Termine
 * unbekannt“ beyond it; without a Terminquelle there are no rows and no quiet text.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import type { Appointment } from '../lib/datetime/appointments';
import { countedText } from '../lib/datetime/framedUnits';
import type { Now } from '../lib/datetime/now';
import { useStellmeldungColour, type Stellmeldung } from '../lib/datetime/stellmeldung';
import { translate } from '../lib/translate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import type { CalendarDays } from './calendarDays';
import type { CalendarPlan } from './calendarPlan';
import { dayInWords, isOver, rowWhen } from './calendarTexts';

/** Props of {@link DayDetails}. */
interface DayDetailsProps {
    /** The Blicktag; none while there is neither a today nor a tapped day. */
    readonly day: number | undefined;
    /** The time of the widget; none while it is not known. */
    readonly now: Now | null | undefined;
    /** Today in the zone of the widget. */
    readonly today: number | undefined;
    /** What the Kalender knows of its days. */
    readonly days: CalendarDays;
    /** Whether a Terminquelle is chosen and has been read: only then the rows say something. */
    readonly listRead: boolean;
    /** The Stundenformat. */
    readonly hours: unknown;
    /** The Stellmeldung of the bound date: it takes the place of the head line's usual text after the day. */
    readonly meldung?: Stellmeldung;
    readonly plan: CalendarPlan;
}

/** A row: the Zeitangabe and the title, or a quiet text alone. */
interface Row {
    readonly when?: string;
    readonly title: string;
    readonly over?: boolean;
}

/**
 * The Tagesdetails.
 *
 * @param props - See {@link DayDetailsProps}.
 * @param props.day - The Blicktag.
 * @param props.now - The time of the widget.
 * @param props.today - Today.
 * @param props.days - What the Kalender knows of its days.
 * @param props.listRead - Whether a chosen list has been read.
 * @param props.hours - The Stundenformat.
 * @param props.meldung - The Stellmeldung of the bound date.
 * @param props.plan - The plan of the Kalender.
 * @returns The head line and the rows, in the height of the plan.
 */
export default function DayDetails({
    day,
    now,
    today,
    days,
    listRead,
    hours,
    meldung,
    plan,
}: DayDetailsProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const quiet = neutralColors(useTheme());
    const { details } = plan;
    const termine: readonly Appointment[] = day === undefined ? [] : (days.termine.get(day) ?? []);
    const holiday = day === undefined ? undefined : days.holidays.get(day);

    let rows: readonly Row[] = [];
    if (listRead && day !== undefined && plan.rows > 0) {
        const known = days.reach && day >= days.reach.first && day <= days.reach.last;
        rows =
            termine.length > 0
                ? termine.slice(0, plan.rows).map(appointment => ({
                      when: now ? rowWhen(appointment, day, { lang, hours, zone: now.zone }) : undefined,
                      title: appointment.title || translate('datetime_termin'),
                      over: now && today !== undefined ? isOver(appointment, { at: now.at, today }) : false,
                  }))
                : [{ title: translate(known ? 'datetime_nichts_geplant_tag' : 'datetime_termine_unbekannt') }];
    }
    const dayText = day === undefined ? '–' : dayInWords(day, lang, today);
    const usual = [
        holiday,
        listRead && termine.length > plan.rows && countedText('datetime_kalender_termine', termine.length, lang),
    ]
        .filter(Boolean)
        .join(' · ');
    const meldungColour = useStellmeldungColour(meldung);

    return (
        <Box
            data-calendar-details=""
            sx={{ height: details.height, flex: 'none', boxSizing: 'border-box', pt: `${details.gap}px` }}
        >
            <Box
                data-calendar-head=""
                sx={{
                    fontSize: details.head,
                    lineHeight: `${details.line}px`,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                }}
            >
                {dayText}
                {meldung ? (
                    <>
                        {' · '}
                        <Box
                            component="span"
                            data-calendar-meldung={meldung.tone}
                            sx={{ color: meldungColour }}
                        >
                            {meldung.text}
                        </Box>
                    </>
                ) : (
                    usual && ` · ${usual}`
                )}
            </Box>
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: 'max-content minmax(0, 1fr)',
                    gridAutoRows: details.line,
                    alignItems: 'baseline',
                    columnGap: `${details.whenGap}px`,
                    lineHeight: `${details.line}px`,
                    whiteSpace: 'nowrap',
                }}
            >
                {rows.map(({ when, title, over }, index) => (
                    <Box
                        key={index}
                        data-calendar-row=""
                        data-over={over || undefined}
                        sx={{ display: 'contents', color: over ? quiet.label : undefined }}
                    >
                        {when && (
                            <>
                                <Typography
                                    variant="inherit"
                                    component="span"
                                    sx={{ fontSize: details.when, color: 'inherit' }}
                                >
                                    {when}
                                </Typography>{' '}
                            </>
                        )}
                        <Typography
                            variant="inherit"
                            component="span"
                            noWrap
                            sx={{ fontSize: details.title, color: 'inherit', gridColumn: when ? undefined : '1 / -1' }}
                        >
                            {title}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}
