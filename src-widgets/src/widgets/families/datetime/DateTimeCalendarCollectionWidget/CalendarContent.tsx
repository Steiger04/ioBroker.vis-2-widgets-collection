/**
 * The content of the Kalender: the Monatsblatt and the Tagesdetails of the Blicktag through the size stages of the
 * family, and its bound date.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/CalendarContent
 * @remarks
 * The Blicktag is the day last tapped, else the Wahl, else today (ADR-0139 no. 3, 4); a new Wahl — tapped or from
 * outside — is the Blicktag, and it comes back with the sheet. A tap writes the day where the date is writable
 * (`calendarChoice`). Voll and Einfach carry the operable sheet and open the Mini-Dialog from the button in the head
 * line of the Tagesdetails while they show less than is set; the tile opens it from the whole surface (ADR-0122
 * Nachtrag „the types one operates“). The size-stage module measures the box and keeps the Inhaltsabstand. With the
 * Mondtage (ADR-0145 no. 5) each day of the sheet shows its moon where the plan has room, the days of a full or new
 * moon standing out, and the Tagesdetails name the main phase of the Blicktag — both from one moment (`moonDays`).
 */
import { Box } from '@mui/material';
import { useContext, useMemo, useState, type ReactElement } from 'react';

import { StellwertDialogLiveRegion, StellwertLiveRegion } from '@/widgets/families/datetime/shared/stellwerte';
import { useMeldungLine } from '@/widgets/families/datetime/shared/meldungLine';

import { CollectionContext } from '@/core/state/CollectionContext';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import type { AllDayAppointment } from '@/widgets/families/datetime/shared/appointments';
import { calendarDayOf, wholeDateText } from '@/widgets/families/datetime/shared/calendarDay';
import { readCalendarData } from './calendarFields';
import { formatDate } from '@/widgets/families/datetime/shared/dateFormat';
import { holidaysOf } from '@/widgets/families/datetime/shared/holiday';
import { calendarNamesOf } from '@/widgets/families/datetime/shared/holidayDays';
import { firstDayOf, type Month } from '@/widgets/families/datetime/shared/monthModel';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import MonthSheet, { type SheetDayInfo } from '@/widgets/families/datetime/shared/MonthSheet';
import { useNowReading, useWidgetZone } from '@/widgets/families/datetime/shared/now';
import { countedText } from '@/widgets/families/datetime/shared/framedUnits';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { isStale } from '@/widgets/families/datetime/shared/upcoming';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import { translate } from '@/core/util/translate';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import SizeStages, { type StageDialog } from '@/widgets/families/shared/SizeStages';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeCalendarCollectionContextProps } from '@/types';
import { useCalendarChoice } from './calendarChoice';
import { calendarDaysOf } from './calendarDays';
import CalendarPlaceNotes from './CalendarPlaceNotes';
import CalendarTile, { tileLinesOf } from './CalendarTile';
import {
    CALENDAR_LEFT_OUT,
    CALENDAR_START,
    calendarDialogHeight,
    calendarPlan,
    calendarStage,
    type CalendarInput,
} from './calendarPlan';
import { calendarTexts } from './calendarTexts';
import DayDetails from './DayDetails';
import { moonDaysIn } from './moonDays';

/** No Feiertage from the family's fields. */
const NO_HOLIDAYS: readonly AllDayAppointment[] = [];

/** Whether two readings of the family's Feiertage name the same days, so the days of the Kalender stay. */
const sameHolidays = (a: readonly AllDayAppointment[], b: readonly AllDayAppointment[]): boolean =>
    a.length === b.length &&
    a.every(
        (holiday, i) =>
            holiday.title === b[i].title && holiday.firstDay === b[i].firstDay && holiday.lastDay === b[i].lastDay,
    );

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
    const { chosen: listChosen } = source;
    const read = useMemo(() => readCalendarData(data), [data]);
    const { textWidths, probes } = useTextWidths(
        useMemo(() => calendarTexts(lang, read.stundenformat), [lang, read.stundenformat]),
    );
    // The same over the beats while settings and widths are: the plan never follows the time (ADR-0122).
    const input = useMemo<CalendarInput>(
        () => ({ data: read, lang, listChosen, textWidths }),
        [read, lang, listChosen, textWidths],
    );
    // Above the parts only what changes with the day or at a threshold, each read so it stays the same until then
    // (ADR-0129, Nachtrag 2026-12-08 no. 1): a new minute draws neither the sheet nor the Tagesdetails.
    const today = useNowReading(now => (now ? calendarDayOf(now.at, now.zone) : undefined));
    const stale = useNowReading(now => (now ? isStale(source.written, now) : false));
    const familyHolidays = useNowReading(
        now => (source.holiday && now ? holidaysOf(source.holiday, now) : NO_HOLIDAYS),
        sameHolidays,
    );
    // The zone alone places the Termine and a Wahl in the form `tag`: they stay while only the server is silent.
    const zone = useWidgetZone();
    const holidayCalendar = (read.feiertagskalender ?? '').trim();
    const days = useMemo(
        () =>
            calendarDaysOf({
                appointments: listChosen ? source.appointments : undefined,
                stale,
                zone: typeof zone === 'string' ? zone : undefined,
                today,
                holidayCalendar,
                familyHolidays,
            }),
        [listChosen, source.appointments, stale, familyHolidays, today, zone, holidayCalendar],
    );
    // The calendar names of the list, for the suggestions of the Feiertagskalender in the panel; the same array while
    // the list says the same.
    const calendarNames = useMemo(() => calendarNamesOf(source.appointments), [source.appointments]);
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
    // The Mondtage in the Zone des Widgets; without one there is no evening to draw them at.
    const moonDays = useMemo(
        () => (read.mondtageZeigen && typeof zone === 'string' ? moonDaysIn(zone) : undefined),
        [read.mondtageZeigen, zone],
    );
    // Without a Standort the moons stand as in the north.
    const south = (useLocation().point?.latitude ?? 0) < 0;
    const choice = useCalendarChoice({ lockPast: read.vergangenheitSperren, zone, today });
    const { chosen } = choice;
    /** The day last tapped; none: the Blicktag is the Wahl, else today. */
    const [tapped, setTapped] = useState<number | undefined>(undefined);
    // A new Wahl — from a tap or from outside — is the Blicktag (ADR-0139 no. 4).
    const [seenChosen, setSeenChosen] = useState(chosen);
    if (seenChosen !== chosen) {
        setSeenChosen(chosen);
        setTapped(undefined);
    }
    const viewed = tapped ?? chosen ?? today;
    const onDay = (day: number): void => {
        choice.tap(day);
        setTapped(day);
    };

    const listRead = listChosen && source.appointments !== undefined;
    const holidaySet = source.holidayChosen || holidayCalendar !== '';
    // What its data point cannot take, not what the user chose only to show (ADR-0143 no. 3).
    const { readOnly } = choice.datum;
    /** The words of a day's count of Termine; none for none or unknown. */
    const countOf = (day: number | undefined): string | undefined => {
        const count = day === undefined || !listRead ? 0 : (days.termine.get(day)?.length ?? 0);
        return count > 0 ? countedText('datetime_kalender_termine', count, lang) : undefined;
    };
    /**
     * What the sheet tells of a day: its Terminmarke, Feiertag, lock and count of Termine for a screen reader; where it
     * shows the Mondtage, its moon, and a full or new moon before the count.
     */
    const dayInfo = (day: number, moons: boolean): SheetDayInfo => {
        const count = countOf(day);
        const moonDay = moons ? moonDays?.of(day) : undefined;
        const name = moonDay?.main?.name;
        const main = name === 'full' || name === 'new' ? name : undefined;
        const words = [main && moonWord(main), count].filter((word): word is string => !!word);
        return {
            termin: days.termine.has(day),
            holiday: days.holidays.get(day),
            locked: choice.locked(day),
            ...(words.length > 0 && { words }),
            ...(moonDay && { moon: { phase: moonDay.phase, ...(main && { main }) } }),
        };
    };
    const tileDay = chosen ?? today;
    const tileHoliday = tileDay === undefined ? undefined : days.holidays.get(tileDay);

    const meldungLine = useMeldungLine();
    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweise.
    const leftOutAt = leftOutPer(CALENDAR_LEFT_OUT, input, choice.datum.operable);
    const drawStage = (
        stage: DrawnStage,
        box: MeasuredBox,
        dialog: StageDialog | undefined,
        inDialog: boolean,
    ): ReactElement => {
        const plan = calendarPlan(box, input, inDialog ? 'dialog' : stage);
        return (
            <Box
                data-calendar-arrangement={plan.arrangement}
                sx={{
                    width: box.width,
                    height: box.height,
                    display: 'flex',
                    flexDirection: plan.arrangement === 'breit' ? 'row' : 'column',
                }}
            >
                {/* The head line shows the Stellmeldung in every stage. */}
                {meldungLine.tell(true)}
                <CalendarPlaceNotes
                    reasons={() => leftOutAt(stage, box).reasons()}
                    input={input}
                    readOnly={readOnly}
                />
                <MonthSheet
                    width={plan.sheet.width}
                    height={plan.sheet.height}
                    weekStart={weekStart}
                    weekNumbers={plan.weekNumbers}
                    dayInfo={day => dayInfo(day, plan.moons)}
                    moons={plan.moons ? { south } : undefined}
                    selection={choice.selection}
                    viewed={viewed}
                    home={today === undefined ? chosen : undefined}
                    onDay={onDay}
                    held={tapped !== undefined}
                    onMonth={setShown}
                    onPaged={title => {
                        // Paging is an action at the widget; the new month is said (spec „Was ein Vorleseprogramm bekommt“).
                        choice.writing.acted();
                        choice.writing.announce(title);
                    }}
                    onBack={() => setTapped(undefined)}
                />
                <DayDetails
                    day={viewed}
                    today={today}
                    days={days}
                    listRead={listRead}
                    hours={read.stundenformat}
                    meldung={choice.meldung}
                    plan={plan}
                    dialog={dialog}
                    moonMain={viewed === undefined ? undefined : moonDays?.of(viewed).main}
                />
            </Box>
        );
    };

    const drawTile = (box: MeasuredBox): ReactElement => {
        const lines = tileLinesOf(box, { holidays: holidaySet, list: listChosen });
        return (
            <>
                {/* The tile shows it in the line of the count, else of the weekday. */}
                {meldungLine.tell(lines.frame || lines.count)}
                <CalendarPlaceNotes
                    reasons={() => leftOutAt('mini', box).reasons()}
                    input={input}
                    readOnly={readOnly}
                />
                <CalendarTile
                    box={box}
                    day={tileDay}
                    lines={lines}
                    holiday={tileHoliday}
                    count={countOf(tileDay)}
                    meldung={choice.meldung}
                />
            </>
        );
    };

    const typeName = translate('datetime_calendar_collection_widget');
    return (
        <>
            {probes}
            <StellwertLiveRegion writing={choice.writing} />
            <SizeStages
                rule={calendarStage}
                data={input}
                ansicht={read.ansicht}
                inset={read.inhaltsabstand}
                renderStage={(stage, box, dialog) => (
                    <>
                        <StellwertDialogLiveRegion writing={choice.writing} />
                        <Stage draw={inDialog => drawStage(stage, box, dialog, inDialog)} />
                    </>
                )}
                renderTile={box => drawTile(box)}
                tap={{
                    opens: (stage: SizeStage, box: MeasuredBox) => leftOutAt(stage, box).opens,
                    label: translate('datetime_kalender_oeffnen'),
                    description: [
                        tileDay === undefined ? undefined : wholeDateText(tileDay, lang),
                        tileHoliday,
                        countOf(tileDay),
                        // Where no line of the tile shows the Stellmeldung, the name of the surface carries it.
                        !meldungLine.shown && choice.meldung?.text,
                    ]
                        .filter(Boolean)
                        .join(', '),
                    controls: ['voll', 'einfach'],
                }}
                name={undefined}
                typeName={typeName}
                dialogSize={CALENDAR_START.dialogSize}
                dialogContentHeight={area => calendarDialogHeight(area, input)}
                // The Blicktag returns when the Mini-Dialog closes (spec „Blicktag kehrt zurück“).
                onDialogClose={() => setTapped(undefined)}
            />
        </>
    );
}

/**
 * Where a stage is drawn: in the widget, or in its Mini-Dialog, which plans it as a dialog.
 *
 * @param props - What draws it.
 * @param props.draw - Draws it, knowing whether it stands in the Mini-Dialog.
 * @returns What it draws.
 */
function Stage({ draw }: { draw: (inDialog: boolean) => ReactElement }): ReactElement {
    return draw(useContext(InMiniDialogContext));
}
