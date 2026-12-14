/**
 * The Tagesdetails of the Kalender (ADR-0139 no. 2): a head line with the Blicktag in words, its Feiertag, with the
 * Mondtage the main phase that falls on it with its time (ADR-0145 no. 5) and, where the rows do not hold them, the
 * number of its Termine; below it room for `termineAnzahl` rows, reserved on every day.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/DayDetails
 * @remarks
 * A row is its Zeitangabe and its title: the title gives way, the Zeitangabe never does. What is over stands in the
 * label colour of the Neutralstufe. An empty day says „Nichts geplant“ within the Reichweite of the list and „Termine
 * unbekannt“ beyond it; without a Terminquelle there are no rows and no quiet text.
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, IconButton, Typography, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { Appointment } from '@/widgets/families/datetime/shared/appointments';
import { wholeDateText } from '@/widgets/families/datetime/shared/calendarDay';
import { countedText } from '@/widgets/families/datetime/shared/framedUnits';
import type { MainPhase } from '@/widgets/families/datetime/shared/moonPhases';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import { useNowReading } from '@/widgets/families/datetime/shared/now';
import { useStellmeldungColour, type Stellmeldung } from '@/widgets/families/datetime/shared/stellmeldung';
import { formatTimeOfDay } from '@/widgets/families/datetime/shared/timeOfDay';
import { translate } from '@/core/util/translate';
import type { StageDialog } from '@/widgets/families/shared/SizeStages';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import type { CalendarDays } from './calendarDays';
import type { CalendarPlan } from './calendarPlan';
import { dayInWords, isOver, rowWhen, rowWhenSaid } from './calendarTexts';

/** Props of {@link DayDetails}. */
interface DayDetailsProps {
    /** The Blicktag; none while there is neither a today nor a tapped day. */
    readonly day: number | undefined;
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
    /** The widget's Mini-Dialog where the stage opens it from its own button; none: no button. */
    readonly dialog?: StageDialog;
    /** With the Mondtage: the main phase that falls on the Blicktag in the Zone des Widgets. */
    readonly moonMain?: MainPhase;
}

/** What the rows read of the widget's time: the zone of their Zeitangaben, and which of them is over. */
interface RowTime {
    readonly zone: string;
    readonly over: readonly boolean[];
}

/** Whether two readings of the rows' time are the same, so the rows stay as they are. */
const sameRowTime = (a: RowTime | undefined, b: RowTime | undefined): boolean =>
    a === b ||
    (!!a &&
        !!b &&
        a.zone === b.zone &&
        a.over.length === b.over.length &&
        a.over.every((over, i) => over === b.over[i]));

/** No Termine to show. */
const NO_TERMINE: readonly Appointment[] = [];

/** A row: the Zeitangabe and the title, or a quiet text alone. */
interface Row {
    readonly when?: string;
    /** The Zeitangabe as read aloud, written out. */
    readonly whenSaid?: string;
    readonly title: string;
    readonly over?: boolean;
}

/**
 * The Tagesdetails.
 *
 * @param props - See {@link DayDetailsProps}.
 * @param props.day - The Blicktag.
 * @param props.today - Today.
 * @param props.days - What the Kalender knows of its days.
 * @param props.listRead - Whether a chosen list has been read.
 * @param props.hours - The Stundenformat.
 * @param props.meldung - The Stellmeldung of the bound date.
 * @param props.plan - The plan of the Kalender.
 * @param props.dialog - The widget's Mini-Dialog where the stage opens it from its own button.
 * @param props.moonMain - The main phase of the Blicktag, with the Mondtage.
 * @returns The head line and the rows, in the height of the plan.
 */
export default function DayDetails({
    day,
    today,
    days,
    listRead,
    hours,
    meldung,
    plan,
    dialog,
    moonMain,
}: DayDetailsProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const quiet = neutralColors(useTheme());
    const { details } = plan;
    const termine: readonly Appointment[] = day === undefined ? [] : (days.termine.get(day) ?? []);
    const holiday = day === undefined ? undefined : days.holidays.get(day);

    const shown = listRead && day !== undefined && plan.rows > 0 ? termine.slice(0, plan.rows) : NO_TERMINE;
    // The rows read „now“ themselves, and only what stays until a Termin is over or the zone changes: a new minute
    // draws nothing here (ADR-0129, Nachtrag 2026-12-08 no. 1).
    const rowTime = useNowReading(
        (now): RowTime | undefined =>
            now
                ? {
                      zone: now.zone,
                      over: shown.map(appointment =>
                          today !== undefined ? isOver(appointment, { at: now.at, today }) : false,
                      ),
                  }
                : undefined,
        sameRowTime,
    );

    let rows: readonly Row[] = [];
    if (listRead && day !== undefined && plan.rows > 0) {
        const known = days.reach && day >= days.reach.first && day <= days.reach.last;
        const zone = rowTime?.zone;
        rows =
            shown.length > 0
                ? shown.map((appointment, index) => ({
                      when: zone ? rowWhen(appointment, day, { lang, hours, zone }) : undefined,
                      whenSaid: zone ? rowWhenSaid(appointment, day, { lang, hours, zone }, today) : undefined,
                      title: appointment.title || translate('datetime_termin'),
                      over: rowTime?.over[index] ?? false,
                  }))
                : [{ title: translate(known ? 'datetime_nichts_geplant_tag' : 'datetime_termine_unbekannt') }];
    }
    const dayText = day === undefined ? '–' : dayInWords(day, lang, today, plan.dayForm);
    const count =
        listRead && termine.length > plan.rows && countedText('datetime_kalender_termine', termine.length, lang);
    // As the Darstellung Mondzyklus writes a main phase: its name and its time in the Zone des Widgets.
    const moonZone = rowTime?.zone;
    const phase =
        moonMain && moonZone
            ? `${moonWord(moonMain.name)} ${formatTimeOfDay(moonMain.at, { lang, hours, zone: moonZone })}`
            : undefined;
    const meldungColour = useStellmeldungColour(meldung);
    // Read whole (ADR-0143 Nr. 8): the day with its year, then what stands after it — the Stellmeldung, else the
    // Feiertag and the count.
    const headSaid =
        day === undefined
            ? undefined
            : [wholeDateText(day, lang), ...(meldung ? [meldung.text] : [holiday, phase, count])]
                  .filter(Boolean)
                  .join(', ');
    const overlay = { position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 } as const;
    const beside = plan.arrangement === 'breit';
    const nowrap = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;
    // On two lines what follows the day stands below it, without the „ · “ before its first part.
    const twoLines = plan.headLines === 2;
    const first = (text: string): string => (twoLines ? text : `\u00a0· ${text}`);

    return (
        <Box
            data-calendar-details=""
            sx={{
                width: details.width,
                height: details.height,
                flex: 'none',
                minWidth: 0,
                boxSizing: 'border-box',
                ...(beside ? { pl: `${details.gap}px` } : { pt: `${details.gap}px` }),
            }}
        >
            <Box
                data-calendar-head=""
                sx={{
                    display: 'flex',
                    alignItems: twoLines ? 'flex-start' : 'center',
                    height: details.line * plan.headLines,
                    fontSize: details.head,
                    lineHeight: `${details.line}px`,
                    whiteSpace: 'nowrap',
                    minWidth: 0,
                }}
            >
                <Box
                    component="span"
                    sx={{ position: 'relative', display: 'flex', flex: '0 1 auto', minWidth: 0 }}
                >
                    <Box
                        data-said=""
                        sx={overlay}
                    >
                        {headSaid ?? ''}
                    </Box>
                    <Box
                        component="span"
                        aria-hidden
                        sx={{
                            display: 'flex',
                            flexDirection: twoLines ? 'column' : 'row',
                            flex: '0 1 auto',
                            minWidth: 0,
                        }}
                    >
                        <Box
                            component="span"
                            sx={{ flex: '0 1 auto', minWidth: 0, ...nowrap }}
                        >
                            {dayText}
                        </Box>
                        <Box
                            component="span"
                            data-calendar-after=""
                            sx={{ display: 'flex', flex: '0 1 auto', minWidth: 0 }}
                        >
                            {meldung ? (
                                <Box
                                    component="span"
                                    data-calendar-meldung={meldung.tone}
                                    sx={{ flex: 'none', color: meldungColour }}
                                >
                                    {first(meldung.text)}
                                </Box>
                            ) : (
                                <>
                                    {holiday ? (
                                        <Box
                                            component="span"
                                            sx={{ flex: '0 1 auto', minWidth: 0, ...nowrap }}
                                        >
                                            {first(holiday)}
                                        </Box>
                                    ) : null}
                                    {phase ? (
                                        <Box
                                            component="span"
                                            data-calendar-moon=""
                                            sx={{ flex: '0 1 auto', minWidth: 0, ...nowrap }}
                                        >
                                            {holiday ? `\u00a0· ${phase}` : first(phase)}
                                        </Box>
                                    ) : null}
                                    {count ? (
                                        <Box
                                            component="span"
                                            sx={{ flex: 'none' }}
                                        >
                                            {holiday || phase ? `\u00a0· ${count}` : first(count)}
                                        </Box>
                                    ) : null}
                                </>
                            )}
                        </Box>
                    </Box>
                </Box>
                {dialog && !dialog.bySurface ? (
                    <IconButton
                        data-calendar-open=""
                        aria-label={translate('datetime_kalender_oeffnen')}
                        aria-haspopup="dialog"
                        aria-expanded={dialog.open}
                        onClick={event => dialog.onOpen(event.currentTarget)}
                        sx={{
                            flex: 'none',
                            ml: 'auto',
                            width: details.open,
                            height: details.line,
                            p: 0,
                            borderRadius: 1,
                            color: quiet.label,
                        }}
                    >
                        <OpenInFull sx={{ fontSize: details.head }} />
                    </IconButton>
                ) : null}
            </Box>
            <Box
                {...(rows.length > 0 && { role: 'list', 'aria-label': translate('datetime_vorlesen_termine') })}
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
                {rows.map(({ when, whenSaid, title, over }, index) => (
                    <Box
                        key={index}
                        role="listitem"
                        data-calendar-row=""
                        data-over={over || undefined}
                        sx={{ display: 'contents', color: over ? quiet.label : undefined }}
                    >
                        {when && (
                            <>
                                <Typography
                                    variant="inherit"
                                    component="span"
                                    sx={{ position: 'relative', fontSize: details.when, color: 'inherit' }}
                                >
                                    <Box
                                        component="span"
                                        data-said=""
                                        sx={overlay}
                                    >
                                        {whenSaid ?? when}
                                    </Box>
                                    <span aria-hidden>{when}</span>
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
