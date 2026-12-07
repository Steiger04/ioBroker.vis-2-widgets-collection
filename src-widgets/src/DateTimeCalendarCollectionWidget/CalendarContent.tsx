/**
 * The content of the Kalender: the Monatsblatt and the Tagesdetails of the Blicktag through the size stages of the
 * family, and its bound date.
 *
 * @module DateTimeCalendarCollectionWidget/CalendarContent
 * @remarks
 * The Blicktag is the day last tapped, else the Wahl, else today (ADR-0139 no. 3, 4); a new Wahl — tapped or from
 * outside — is the Blicktag, and it comes back with the sheet. A tap writes the day where the date is writable
 * (`calendarChoice`). Voll and Einfach carry the operable sheet and open the Mini-Dialog from the button in the head
 * line of the Tagesdetails while they show less than is set; the tile opens it from the whole surface (ADR-0122
 * Nachtrag „the types one operates“). The size-stage module measures the box and keeps the Inhaltsabstand.
 */
import { Box } from '@mui/material';
import { useContext, useMemo, useState, type ReactElement } from 'react';

import { StellwertDialogLiveRegion, StellwertLiveRegion } from '../lib/datetime/stellwerte';
import { useMeldungLine } from '../lib/datetime/meldungLine';

import { CollectionContext } from '../components/CollectionProvider';
import { useAppointments } from '../lib/datetime/appointmentSource';
import { calendarDayOf, wholeDateText } from '../lib/datetime/calendarDay';
import { readCalendarData } from '../lib/datetime/calendarFields';
import { formatDate } from '../lib/datetime/dateFormat';
import { holidaysOf } from '../lib/datetime/holiday';
import { firstDayOf, type Month } from '../lib/datetime/monthModel';
import { useTellPanel } from '../lib/datetime/panelReport';
import MonthSheet, { type SheetDayInfo } from '../lib/datetime/MonthSheet';
import { useNow, useWidgetZone } from '../lib/datetime/now';
import { useTellsPlace } from '../lib/datetime/placeNote';
import { countedText } from '../lib/datetime/framedUnits';
import { useTextWidths } from '../lib/datetime/textWidths';
import { isStale } from '../lib/datetime/upcoming';
import { weekStartOf } from '../lib/datetime/weekdays';
import { translate } from '../lib/translate';
import { InMiniDialogContext } from '../lib/widgetFamily/MiniDialog';
import SizeStages, { type StageDialog } from '../lib/widgetFamily/SizeStages';
import type { DrawnStage, MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import type { DateTimeCalendarCollectionContextProps } from '../types';
import { useCalendarChoice } from './calendarChoice';
import { calendarDaysOf } from './calendarDays';
import CalendarPlaceNotes, { type CalendarLeftOut } from './CalendarPlaceNotes';
import CalendarTile, { tileLinesOf } from './CalendarTile';
import {
    CALENDAR_START,
    calendarDialogHeight,
    calendarPlan,
    calendarSettings,
    calendarStage,
    type CalendarInput,
    type CalendarPlan,
} from './calendarPlan';
import { calendarTexts } from './calendarTexts';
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
    const now = useNow('minute');
    const today = now ? calendarDayOf(now.at, now.zone) : undefined;
    // The zone alone places the Termine and a Wahl in the form `tag`: they stay while only the server is silent.
    const zone = useWidgetZone();
    const holidayCalendar = (read.feiertagskalender ?? '').trim();
    const days = useMemo(
        () =>
            calendarDaysOf({
                appointments: listChosen ? source.appointments : undefined,
                stale: now ? isStale(source.written, now) : false,
                zone: typeof zone === 'string' ? zone : undefined,
                today,
                holidayCalendar,
                familyHolidays: source.holiday && now ? holidaysOf(source.holiday, now) : [],
            }),
        [listChosen, source.appointments, source.written, source.holiday, now, today, zone, holidayCalendar],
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
    const choice = useCalendarChoice({ form: read.datumForm, lockPast: read.vergangenheitSperren, zone, today });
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
    const datumObject = (data as { datumObject?: { write?: unknown } }).datumObject;
    const readOnly = choice.datum.bound && datumObject?.write === false;
    /** The words of a day's count of Termine; none for none or unknown. */
    const countOf = (day: number | undefined): string | undefined => {
        const count = day === undefined || !listRead ? 0 : (days.termine.get(day)?.length ?? 0);
        return count > 0 ? countedText('datetime_kalender_termine', count, lang) : undefined;
    };
    /** What the sheet tells of a day: its Terminmarke, Feiertag, lock and count of Termine for a screen reader. */
    const dayInfo = (day: number): SheetDayInfo => {
        const count = countOf(day);
        return {
            termin: days.termine.has(day),
            holiday: days.holidays.get(day),
            locked: choice.locked(day),
            ...(count && { words: [count] }),
        };
    };
    const tileDay = chosen ?? today;
    const tileHoliday = tileDay === undefined ? undefined : days.holidays.get(tileDay);
    const settings = calendarSettings(input);
    /** What a plan leaves out of the settings. */
    const leftOutOf = (plan: CalendarPlan): CalendarLeftOut => ({ sheet: false, ...plan.leftOut });

    const meldungLine = useMeldungLine();
    const drawStage = (
        stage: DrawnStage,
        box: MeasuredBox,
        dialog: StageDialog | undefined,
        inDialog: boolean,
        tells: boolean,
    ): ReactElement => {
        const plan = calendarPlan(box, input, inDialog ? 'dialog' : stage);
        const ruled = calendarStage(box, input);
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
                {tells ? (
                    <CalendarPlaceNotes
                        leftOut={leftOutOf(plan)}
                        bySize={
                            ruled === 'mini' ? { sheet: true, ...settings } : leftOutOf(calendarPlan(box, input, ruled))
                        }
                        rows={settings.rows}
                        stage={stage}
                        readOnly={readOnly}
                    />
                ) : null}
                <MonthSheet
                    width={plan.sheet.width}
                    height={plan.sheet.height}
                    weekStart={weekStart}
                    weekNumbers={plan.weekNumbers}
                    dayInfo={dayInfo}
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
                    now={now}
                    today={today}
                    days={days}
                    listRead={listRead}
                    hours={read.stundenformat}
                    meldung={choice.meldung}
                    plan={plan}
                    dialog={dialog}
                />
            </Box>
        );
    };

    const drawTile = (box: MeasuredBox, tells: boolean): ReactElement => {
        const lines = tileLinesOf(box, { holidays: holidaySet, list: listChosen });
        return (
            <>
                {/* The tile shows it in the line of the count, else of the weekday. */}
                {meldungLine.tell(lines.frame || lines.count)}
                {tells ? (
                    <CalendarPlaceNotes
                        leftOut={{ sheet: true, ...settings }}
                        bySize={{ sheet: true, ...settings }}
                        rows={settings.rows}
                        stage="mini"
                        readOnly={readOnly}
                    />
                ) : null}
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
                        <Stage draw={(inDialog, tells) => drawStage(stage, box, dialog, inDialog, tells)} />
                    </>
                )}
                renderTile={box => <Stage draw={(_inDialog, tells) => drawTile(box, tells)} />}
                tap={{
                    opens: (stage: SizeStage, box: MeasuredBox) =>
                        stage === 'mini' || calendarPlan(box, input, stage).opens,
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
 * Where a stage or the tile is drawn: in the widget, where it may tell its panel, or in its Mini-Dialog.
 *
 * @param props - What draws it.
 * @param props.draw - Draws it, knowing whether it stands in the Mini-Dialog and tells the panel.
 * @returns What it draws.
 */
function Stage({ draw }: { draw: (inDialog: boolean, tells: boolean) => ReactElement }): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    const tells = useTellsPlace();
    return draw(inDialog, tells);
}
