/**
 * The content of the Kalender: the Monatsblatt and the Tagesdetails of the Blicktag, through the size stages of the
 * family.
 *
 * @module DateTimeCalendarCollectionWidget/CalendarContent
 * @remarks
 * The Blicktag is today, or the day last tapped (ADR-0139 no. 3); a tap without a writable date only sets it. It
 * comes back to today with the sheet. The size-stage module measures the box and keeps the Inhaltsabstand.
 */
import { Box } from '@mui/material';
import { useContext, useMemo, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useAppointments } from '../lib/datetime/appointmentSource';
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { readCalendarData } from '../lib/datetime/calendarFields';
import { formatDate } from '../lib/datetime/dateFormat';
import { holidaysOf } from '../lib/datetime/holiday';
import { firstDayOf, type Month } from '../lib/datetime/monthModel';
import { useTellPanel } from '../lib/datetime/panelReport';
import MonthSheet, { type SheetDayInfo } from '../lib/datetime/MonthSheet';
import { useNow } from '../lib/datetime/now';
import { isStale } from '../lib/datetime/upcoming';
import { weekStartOf } from '../lib/datetime/weekdays';
import { translate } from '../lib/translate';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimeCalendarCollectionContextProps } from '../types';
import { calendarDaysOf } from './calendarDays';
import CalendarTile from './CalendarTile';
import { CALENDAR_START, calendarPlan, calendarStage, type CalendarInput } from './calendarPlan';
import DayDetails from './DayDetails';

/** What the host knows and the widget's data does not. */
export interface CalendarHost {
    /**
     * The Wochenbeginn (ADR-0132 no. 6), as the class read it from the system settings; without them (a body rendered
     * on its own) that of the language.
     */
    readonly weekStart?: number;
}

/**
 * The content of the Kalender.
 *
 * @param host - See {@link CalendarHost}.
 * @returns The content (empty before the first measurement).
 */
export default function CalendarContent(host: CalendarHost): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeCalendarCollectionContextProps;
    const weekStart = host.weekStart ?? weekStartOf(undefined, lang);
    const { data } = widget;
    const source = useAppointments();
    const { chosen } = source;
    const read = useMemo(() => readCalendarData(data), [data]);
    // The same over the beats while the settings are: the plan never follows the time (ADR-0122).
    const input = useMemo<CalendarInput>(() => ({ data: read, lang, listChosen: chosen }), [read, lang, chosen]);
    const now = useNow('minute');
    const today = now ? calendarDayOf(now.at, now.zone) : undefined;
    const holidayCalendar = (read.feiertagskalender ?? '').trim();
    const days = useMemo(
        () =>
            calendarDaysOf({
                appointments: chosen ? source.appointments : undefined,
                stale: now ? isStale(source.written, now) : false,
                zone: now?.zone,
                today,
                holidayCalendar,
                familyHolidays: source.holiday && now ? holidaysOf(source.holiday, now) : [],
            }),
        [chosen, source.appointments, source.written, source.holiday, now, today, holidayCalendar],
    );
    // The calendar names of the list, for the suggestions of the Feiertagskalender in the panel; the same array while
    // the list says the same.
    const calendarNames = useMemo(
        () =>
            [...new Set((source.appointments ?? []).flatMap(({ calendar }) => (calendar ? [calendar] : [])))].sort(
                (a, b) => a.localeCompare(b),
            ),
        [source.appointments],
    );
    useTellPanel('kalendernamen', calendarNames);
    /** The month the sheet shows. */
    const [shown, setShown] = useState<Month | undefined>(undefined);
    const lastShown = shown === undefined ? undefined : firstDayOf(shown + 1) - 1;
    const reach = days.reach;
    useTellPanel(
        'reichweite',
        reach !== undefined &&
            lastShown !== undefined &&
            lastShown > reach.last &&
            translate('datetime_kalender_reichweite', formatDate(reach.last, { lang, name: 'kurz' })),
    );
    const dayInfo = (day: number): SheetDayInfo => ({ termin: days.termine.has(day), holiday: days.holidays.get(day) });
    /** The day last tapped; none: the Blicktag is today. */
    const [tapped, setTapped] = useState<number | undefined>(undefined);
    const viewed = tapped ?? today;

    const draw = (box: MeasuredBox): ReactElement => {
        const plan = calendarPlan(box, input);
        return (
            <Box sx={{ width: box.width, height: box.height, display: 'flex', flexDirection: 'column' }}>
                <MonthSheet
                    width={plan.sheet.width}
                    height={plan.sheet.height}
                    weekStart={weekStart}
                    weekNumbers={read.kalenderwocheZeigen}
                    dayInfo={dayInfo}
                    viewed={viewed}
                    onDay={setTapped}
                    held={tapped !== undefined}
                    onMonth={setShown}
                    onBack={() => setTapped(undefined)}
                />
                <DayDetails
                    day={viewed}
                    now={now}
                    today={today}
                    days={days}
                    listRead={chosen && source.appointments !== undefined}
                    hours={read.stundenformat}
                    plan={plan}
                />
            </Box>
        );
    };

    return (
        <SizeStages
            rule={calendarStage}
            data={input}
            ansicht={read.ansicht}
            inset={read.inhaltsabstand}
            renderStage={(_stage, box) => draw(box)}
            renderTile={() => <CalendarTile day={viewed} />}
            name={undefined}
            typeName={translate('datetime_calendar_collection_widget')}
            dialogSize={CALENDAR_START.dialogSize}
        />
    );
}
