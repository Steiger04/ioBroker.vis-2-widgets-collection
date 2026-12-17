/**
 * The Monatsblatt (ADR-0135 with its Nachträge): the family's own grid of six weeks for Kalender and Zeitraum,
 * not MUI's DateCalendar — today in the zone of the widget, the Kalenderwoche after ISO, its measures by the Maßstab.
 *
 * @module widgets/families/datetime/shared/MonthSheet
 * @remarks
 * The type hands in, per day, its Terminmarke, Feiertag name, lock and words for a screen reader; besides the
 * Auswahl (none, one day, a range with an open end), the viewed day, the home month and `onDay`. The sheet draws,
 * pages and comes back; what a tap means is the type's. It opens no picker surface and loads no picker code. With the
 * Mondtage (ADR-0145 no. 5) each day carries its moon above the disc, in a cell taller by it.
 * Model: `widgets/families/datetime/shared/monthModel`; measures: `widgets/families/datetime/shared/monthSheetPlan`; tones: `widgets/families/datetime/shared/monthSheetColors`.
 */
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Box, Button, IconButton, useTheme } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import {
    useContext,
    useEffect,
    useInsertionEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type KeyboardEvent,
    type PointerEvent,
    type ReactElement,
    type RefObject,
} from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { onBeat } from '@/widgets/families/shared/beat';
import { calendarDayOf, dateOf, wholeDateText } from './calendarDay';
import DayMoon, { type SheetMoon } from './DayMoon';
import { MINUTE } from '@/widgets/families/shared/durations';
import { formatterOf } from '@/widgets/families/shared/formatters';
import { firstDayOf, homeMonthOf, monthModel, monthOf, weekdayOf, type Month, type SheetDay } from './monthModel';
import { monthSheetColors, type MonthSheetColors } from './monthSheetColors';
import { monthSheetPlan, type MonthSheetPlan } from './monthSheetPlan';
import { useNowReading } from '@/widgets/families/shared/now';
import { useOwnTextColour } from './ownTextColour';
import { useTextWidths, type MeasuredTexts } from './textWidths';
import { weekdayName, weekOrder } from './weekdays';
import { deviceZone } from '@/widgets/families/shared/deviceZone';

/** What the type tells of a day. */
export interface SheetDayInfo {
    /** The day has Termine: the Terminmarke. */
    readonly termin?: boolean;
    /** The name of its Feiertag: drawn like a Sunday, read after „today“. */
    readonly holiday?: string;
    /** Locked (e.g. in the past): shown and behaving like a foreign day. */
    readonly locked?: boolean;
    /** The type's words for a screen reader, after the Feiertag („1 Termin“, „Beginn“). */
    readonly words?: readonly string[];
    /** Its moon, where the sheet shows the Mondtage. */
    readonly moon?: SheetMoon;
}

/** The Auswahl the sheet shows: what is stored. */
export type SheetSelection =
    | { readonly kind: 'none' }
    | { readonly kind: 'day'; readonly day: number }
    /** A range; without `to` its end is open and only the beginning shows. */
    | { readonly kind: 'range'; readonly from: number; readonly to?: number };

/** Props of {@link MonthSheet}. */
export interface MonthSheetProps {
    /** The room the type gives the sheet, in px. */
    readonly width: number;
    readonly height: number;
    /** The Wochenbeginn (ADR-0132 no. 6), 0 = Sunday. */
    readonly weekStart: number;
    /** Whether it shows the KW column. */
    readonly weekNumbers?: boolean;
    /** What the type tells of a day; nothing by default. */
    readonly dayInfo?: (day: number) => SheetDayInfo | undefined;
    /** The stored Auswahl; none by default. */
    readonly selection?: SheetSelection;
    /** The viewed day (the Kalender's Blicktag): a tinted disc where it is neither chosen nor today. */
    readonly viewed?: number;
    /** A day whose month is the home month (the pressed end in the Stellfläche); else today's month. */
    readonly home?: number;
    /** A day of the shown month was tapped (or chosen with Enter or Space); never a foreign or locked one. */
    readonly onDay: (day: number) => void;
    /**
     * The sheet shows another month after the user paged (arrows, „Heute“, swipe, keyboard): its title, for the
     * type's live region. Never for the silent way back or for following today.
     */
    readonly onPaged?: (title: string) => void;
    /** A count the type raises to bring the sheet back to its home month, as when its Mini-Dialog closes. */
    readonly backHome?: number;
    /**
     * The type holds something the way back resets (the Kalender's tapped Blicktag): while it does, two minutes without
     * input bring the sheet back also from its home month.
     */
    readonly held?: boolean;
    /** The sheet came back by itself — after two minutes without input, or on {@link MonthSheetProps.backHome}. */
    readonly onBack?: () => void;
    /** The month the sheet shows, whenever it changes, also the first and the way back: for what the type tells. */
    readonly onMonth?: (month: Month) => void;
    /** The Mondtage: every day with its moon, as seen from the south or not; none by default. */
    readonly moons?: { readonly south: boolean };
}

/** Without input for this long, a sheet paged away comes back to its home month (a start value). */
const BACK_HOME_AFTER = 2 * MINUTE;

/** A swipe pages from this far, in px, and only where it is more horizontal than vertical. */
const SWIPE_FROM = 40;

/** Pointers that swipe: a finger or a pen, never the mouse. */
const SWIPING_POINTERS: readonly string[] = ['touch', 'pen'];

/** No beat: a sheet that shows its home month waits for no minute. */
const NO_BEAT = (): (() => void) => () => undefined;

/** The slide of the weeks when paged, from the side the new month comes from. */
const SLIDES = {
    forward: keyframes`from { transform: translateX(24%); opacity: 0; } to { transform: none; opacity: 1; }`,
    back: keyframes`from { transform: translateX(-24%); opacity: 0; } to { transform: none; opacity: 1; }`,
} as const;

/** The days in a month. */
const lengthOf = (month: Month): number => firstDayOf(month + 1) - firstDayOf(month);

/**
 * The day a key moves the focus to, after the WAI-ARIA date grid: a day and a week with the arrows, the week's
 * start and end with Home and End, a month with PageUp and PageDown (a year with Shift), the day kept where the
 * month has it.
 *
 * @param event - The key and Shift.
 * @param event.key - The key.
 * @param event.shiftKey - Whether Shift is held.
 * @param from - The focused day.
 * @param weekStart - The Wochenbeginn.
 * @returns The day; none for a key that moves nothing.
 */
function movedBy(
    { key, shiftKey }: { readonly key: string; readonly shiftKey: boolean },
    from: number,
    weekStart: number,
): number | undefined {
    const intoWeek = (weekdayOf(from) - weekStart + 7) % 7;
    const steps: Readonly<Record<string, number>> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
        Home: -intoWeek,
        End: 6 - intoWeek,
    };
    if (key in steps) {
        return from + steps[key];
    }
    if (key !== 'PageUp' && key !== 'PageDown') {
        return undefined;
    }
    const month = monthOf(from) + (key === 'PageUp' ? -1 : 1) * (shiftKey ? 12 : 1);
    const date = from - firstDayOf(monthOf(from)) + 1;
    return firstDayOf(month) + Math.min(date, lengthOf(month)) - 1;
}

const NONE: SheetSelection = { kind: 'none' };

/** Where a day lies in the band of a range. */
type BandPart = 'start' | 'middle' | 'end';

/** The ISO date of a calendar day, the test marker of its button. */
const isoOf = (day: number): string => dateOf(day).toISOString().slice(0, 10);

/** The title of a month, „Dezember 2026“. */
const titleOf = (month: Month, lang: string): string =>
    formatterOf(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        Date.UTC(Math.floor(month / 12), month % 12, 1),
    );

/** The beginning of a selection: the chosen day, a range's beginning. */
const chosenOf = (selection: SheetSelection): number | undefined =>
    selection.kind === 'day' ? selection.day : selection.kind === 'range' ? selection.from : undefined;

/** Whether a day is a disc of the selection: the chosen day, or an end of a range. */
const isEnd = (selection: SheetSelection, day: number): boolean =>
    selection.kind === 'day'
        ? selection.day === day
        : selection.kind === 'range' && (selection.from === day || selection.to === day);

/** Where a day lies in the band of a range; none outside it, for a range of one day or with an open end. */
function bandPartOf(selection: SheetSelection, day: number): BandPart | undefined {
    if (selection.kind !== 'range' || selection.to === undefined || selection.to === selection.from) {
        return undefined;
    }
    const low = Math.min(selection.from, selection.to);
    const high = Math.max(selection.from, selection.to);
    if (day < low || day > high) {
        return undefined;
    }
    return day === low ? 'start' : day === high ? 'end' : 'middle';
}

/** Whether a day belongs to the stored Auswahl: `aria-selected`. */
const isSelected = (selection: SheetSelection, day: number): boolean =>
    isEnd(selection, day) || bandPartOf(selection, day) !== undefined;

/** Today by the device's clock and zone: the home month of a sheet without a known today. */
const deviceToday = (): number => calendarDayOf(Date.now(), deviceZone());

/** Props of {@link DayCell}. */
interface DayCellProps {
    readonly sheetDay: SheetDay;
    readonly info: SheetDayInfo | undefined;
    readonly selection: SheetSelection;
    readonly viewed: number | undefined;
    readonly focused: boolean;
    readonly plan: MonthSheetPlan;
    readonly colors: MonthSheetColors;
    readonly lang: string;
    readonly onDay: (day: number) => void;
    readonly onFocus: (day: number) => void;
    /** The Mondtage; none: the cell as without them. */
    readonly moons?: { readonly south: boolean };
}

/**
 * One day of the sheet: a cell of the grid with its button, the band beneath, disc, ring, number and Terminmarke; with
 * the Mondtage its moon above the button.
 *
 * @param props - Component props, see {@link DayCellProps}.
 * @param props.sheetDay - The day in the model.
 * @param props.info - What the type tells of it.
 * @param props.selection - The stored Auswahl.
 * @param props.viewed - The viewed day.
 * @param props.focused - Whether it is the grid's one tab stop.
 * @param props.plan - The measures.
 * @param props.colors - The tones.
 * @param props.lang - The language.
 * @param props.onDay - Tells the type of a tap.
 * @param props.onFocus - Moves the grid's tab stop to the day.
 * @param props.moons - The Mondtage.
 * @returns The cell.
 */
function DayCell({
    sheetDay,
    info,
    selection,
    viewed,
    focused,
    plan,
    colors,
    lang,
    onDay,
    onFocus,
    moons,
}: DayCellProps): ReactElement {
    const theme = useTheme();
    const { day, date, foreign, weekend, today } = sheetDay;
    const inactive = foreign || Boolean(info?.locked);
    const end = isEnd(selection, day);
    const band = bandPartOf(selection, day);
    const tone = end ? 'chosen' : viewed === day && !today ? 'viewed' : 'none';
    const onTint = tone === 'viewed' || band !== undefined;
    let number: string | undefined;
    if (tone === 'chosen') {
        number = colors.chosen.number;
    } else if (inactive) {
        number = onTint ? colors.tint.foreign : colors.foreign;
    } else if (onTint) {
        number = colors.tint.number;
    } else if (weekend || info?.holiday) {
        number = colors.label;
    }
    const knob = plan.disc + 2 * (plan.ringGap + plan.ringLine);
    // With the Mondtage the moon stands above the button: the two stand in the middle of the cell together.
    const moonRoom = moons ? (plan.moon ?? 0) : 0;
    const label = [
        wholeDateText(day, lang),
        today && translate('datetime_monatsblatt_heute_zusatz'),
        info?.holiday,
        ...(info?.words ?? []),
    ]
        .filter(Boolean)
        .join(', ');
    return (
        <Box
            role="gridcell"
            aria-selected={isSelected(selection, day) || undefined}
            sx={{
                position: 'relative',
                flex: '1 1 0',
                minWidth: 0,
                height: plan.cellHeight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...(moons && { flexDirection: 'column' }),
            }}
        >
            {band && (
                <Box
                    data-mark="band"
                    data-band={band}
                    sx={{
                        position: 'absolute',
                        top: (plan.cellHeight - plan.disc + moonRoom) / 2,
                        height: plan.disc,
                        left: band === 'start' ? '50%' : 0,
                        right: band === 'end' ? '50%' : 0,
                        borderRadius: 0,
                        bgcolor: colors.tint.surface,
                    }}
                />
            )}
            {moons && (
                <DayMoon
                    moon={info?.moon}
                    size={moonRoom}
                    south={moons.south}
                    ink={inactive ? colors.foreign : undefined}
                    quiet={inactive}
                />
            )}
            <Box
                component="button"
                type="button"
                data-sheet-day={isoOf(day)}
                aria-label={label}
                aria-current={today ? 'date' : undefined}
                aria-disabled={inactive || undefined}
                tabIndex={focused && !foreign ? 0 : -1}
                onClick={inactive ? undefined : () => onDay(day)}
                onFocus={foreign ? undefined : () => onFocus(day)}
                sx={{
                    position: 'relative',
                    width: knob,
                    height: knob,
                    p: 0,
                    border: 0,
                    borderRadius: '50%',
                    bgcolor: 'transparent',
                    color: 'inherit',
                    font: 'inherit',
                    cursor: inactive ? 'default' : 'pointer',
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'currentColor', outlineOffset: -2 },
                    ...(!inactive && {
                        '@media (hover: hover) and (pointer: fine)': {
                            '&:hover [data-tone="none"]': { bgcolor: colors.hover },
                        },
                    }),
                }}
            >
                <Box
                    data-mark="disc"
                    data-tone={tone}
                    sx={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: plan.disc,
                        height: plan.disc,
                        transform: 'translate(-50%, -50%)',
                        borderRadius: '50%',
                        bgcolor:
                            tone === 'chosen'
                                ? colors.chosen.disc
                                : tone === 'viewed'
                                  ? colors.tint.surface
                                  : 'transparent',
                    }}
                />
                {today && (
                    <Box
                        data-mark="ring"
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            width: knob,
                            height: knob,
                            boxSizing: 'border-box',
                            borderStyle: 'solid',
                            borderWidth: plan.ringLine,
                            borderColor: 'currentColor',
                            borderRadius: '50%',
                            bgcolor: 'transparent',
                        }}
                    />
                )}
                <Box
                    component="span"
                    data-mark="number"
                    aria-hidden
                    sx={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: '50%',
                        transform: 'translateY(-60%)',
                        fontSize: plan.number,
                        lineHeight: 1,
                        fontWeight: today ? theme.typography.fontWeightBold : undefined,
                        fontVariantNumeric: 'tabular-nums',
                        color: number,
                    }}
                >
                    {date}
                </Box>
                <Box
                    data-mark="termin"
                    aria-hidden
                    sx={{
                        position: 'absolute',
                        left: '50%',
                        top: `calc(50% + ${plan.markDrop - plan.markHeight / 2}px)`,
                        width: plan.markWidth,
                        height: plan.markHeight,
                        transform: 'translateX(-50%)',
                        borderRadius: plan.markHeight / 2,
                        bgcolor: number ?? 'currentColor',
                        visibility: info?.termin ? 'visible' : 'hidden',
                    }}
                />
            </Box>
        </Box>
    );
}

/**
 * The way back to the home month: kein Takt außer dem gemeinsamen — at each change of the minute of the family's beat,
 * while the sheet is paged away or held, two minutes without input bring it back (two to three minutes after the last
 * input). It draws nothing, so the minute it reads draws no day of the sheet (ADR-0129, Nachtrag 2026-12-08 no. 1).
 *
 * @param props - Component props.
 * @param props.away - Whether the sheet is paged away or the type holds something.
 * @param props.lastInputRef - When the user last did something on the sheet, by the device's clock.
 * @param props.onBack - Brings the sheet back.
 * @returns Nothing.
 */
function WayBack({
    away,
    lastInputRef,
    onBack,
}: {
    readonly away: boolean;
    readonly lastInputRef: RefObject<number>;
    readonly onBack: () => void;
}): null {
    const minute = useSyncExternalStore(away ? onBeat : NO_BEAT, () => Math.floor(Date.now() / MINUTE));
    /** Whether the sheet was away at the last check: a hold the type begins counts from its beginning. */
    const wasAway = useRef(false);
    useEffect(() => {
        if (!away) {
            wasAway.current = false;
        } else if (!wasAway.current) {
            wasAway.current = true;
            lastInputRef.current = Math.max(lastInputRef.current, Date.now());
        } else if (Date.now() - lastInputRef.current >= BACK_HOME_AFTER) {
            onBack();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- checked on the minute and on leaving or coming home
    }, [minute, away]);
    return null;
}

/**
 * The Monatsblatt.
 *
 * @param props - Component props, see {@link MonthSheetProps}.
 * @param props.width - The room's width.
 * @param props.height - The room's height.
 * @param props.weekStart - The Wochenbeginn.
 * @param props.weekNumbers - Whether it shows the KW column.
 * @param props.dayInfo - What the type tells of a day.
 * @param props.selection - The stored Auswahl.
 * @param props.viewed - The viewed day.
 * @param props.home - A day of the home month.
 * @param props.onDay - Tells the type of a tap.
 * @param props.onPaged - Tells the type the new month after own paging.
 * @param props.backHome - Raised by the type to bring the sheet back.
 * @param props.held - Whether the type holds something the way back resets.
 * @param props.onBack - Tells the type that the sheet came back by itself.
 * @param props.onMonth - Tells the type the month the sheet shows.
 * @param props.moons - The Mondtage.
 * @returns The sheet: head, weekday row and six weeks.
 */
export default function MonthSheet({
    width,
    height,
    weekStart,
    weekNumbers = false,
    dayInfo,
    selection = NONE,
    viewed,
    home,
    onDay,
    onPaged,
    backHome,
    held = false,
    onBack,
    onMonth,
    moons,
}: MonthSheetProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const theme = useTheme();
    const colors = monthSheetColors(theme, useOwnTextColour());
    const reducedMotion = useReducedMotion();
    const today = useNowReading(now => (now ? calendarDayOf(now.at, now.zone) : undefined));
    const homeMonth = homeMonthOf({
        today,
        home,
        chosen: chosenOf(selection),
        device: today === undefined ? deviceToday() : today,
    });
    const [paged, setPaged] = useState<Month | undefined>(undefined);
    const shown = paged ?? homeMonth;
    /** The day the keyboard or a tap moved the grid's tab stop to. */
    const [focus, setFocus] = useState<number | undefined>(undefined);
    /** The side the shown month came from when the user paged; none after the silent way back. */
    const [slide, setSlide] = useState<keyof typeof SLIDES | undefined>(undefined);
    /** When the user last did something on the sheet, by the device's clock. */
    const lastInput = useRef(0);
    /** Whether the keyboard moved the focus, so it follows into the drawn day. */
    const focusMoved = useRef(false);
    const swipeStart = useRef<{ readonly x: number; readonly y: number } | undefined>(undefined);
    const sheet = useRef<HTMLDivElement>(null);

    const measured = useMemo<MeasuredTexts<'weekdayShort' | 'heute'>>(
        () => ({
            weekdayShort: { texts: () => weekOrder(0).map(d => weekdayName(d, lang, 'kurz')), font: 12, fixed: 2.2 },
            heute: { texts: () => [translate('datetime_monatsblatt_heute')], font: 13, fixed: 3.2 },
        }),
        [lang],
    );
    const { textWidths, probes } = useTextWidths(measured);
    const plan = monthSheetPlan({ width, height, weekNumbers, moons: moons !== undefined, textWidths });
    const model = useMemo(() => monthModel(shown, weekStart, today), [shown, weekStart, today]);
    const title = titleOf(shown, lang);

    const chosen = chosenOf(selection);
    const inShown = (day: number | undefined): day is number => day !== undefined && monthOf(day) === shown;
    let focusDay = model.days.find(({ foreign }) => !foreign)!.day;
    if (inShown(focus)) {
        focusDay = focus;
    } else if (inShown(chosen)) {
        focusDay = chosen;
    } else if (inShown(today)) {
        focusDay = today;
    }

    // The type's callback read when the sheet comes back: a new one each render never re-runs the checks below.
    const onBackRef = useRef(onBack);
    useInsertionEffect(() => {
        onBackRef.current = onBack;
    });
    /** Back to the home month, silently: no slide, nothing told but to the type that the sheet came back. */
    const backToHome = (): void => {
        setPaged(undefined);
        setFocus(undefined);
        setSlide(undefined);
        onBackRef.current?.();
    };

    /**
     * Shows a month the user paged to and tells the type; the home month is no page of its own, the sheet follows
     * it again.
     */
    const page = (month: Month): void => {
        lastInput.current = Date.now();
        if (month === shown) {
            return;
        }
        setPaged(month === homeMonth ? undefined : month);
        setSlide(month > shown ? 'forward' : 'back');
        onPaged?.(titleOf(month, lang));
    };
    const todayMonth = today === undefined ? undefined : monthOf(today);
    const goHeute = (): void => {
        if (todayMonth !== undefined) {
            page(todayMonth !== shown ? todayMonth : homeMonth);
        }
    };

    const away = paged !== undefined || held;

    // The type closes the sheet's Mini-Dialog, or else asks it back.
    const askedBack = useRef(backHome);
    useEffect(() => {
        if (askedBack.current !== backHome) {
            askedBack.current = backHome;
            backToHome();
        }
    }, [backHome]);

    useEffect(() => onMonth?.(shown), [shown, onMonth]);

    // The keyboard's focus follows into the day it moved to, also across the edge of a month.
    useLayoutEffect(() => {
        if (focusMoved.current) {
            focusMoved.current = false;
            sheet.current?.querySelector<HTMLElement>(`[data-sheet-day="${isoOf(focusDay)}"]`)?.focus();
        }
    });

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        if (!(event.target as HTMLElement).dataset.sheetDay) {
            return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
            // As a tap; the native click of the button stays out, so it counts once.
            event.preventDefault();
            if (!(event.target as HTMLElement).hasAttribute('aria-disabled')) {
                onDay(focusDay);
            }
            return;
        }
        const target = movedBy(event, focusDay, weekStart);
        if (target === undefined) {
            return;
        }
        event.preventDefault();
        focusMoved.current = true;
        setFocus(target);
        page(monthOf(target));
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
        swipeStart.current = SWIPING_POINTERS.includes(event.pointerType)
            ? { x: event.clientX, y: event.clientY }
            : undefined;
    };
    const onPointerUp = (event: PointerEvent<HTMLDivElement>): void => {
        const start = swipeStart.current;
        swipeStart.current = undefined;
        if (!start || !SWIPING_POINTERS.includes(event.pointerType)) {
            return;
        }
        const dx = event.clientX - start.x;
        if (Math.abs(dx) >= SWIPE_FROM && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
            page(shown + (dx < 0 ? 1 : -1));
        }
    };

    const arrowSx = { width: plan.arrow, height: plan.arrow, flex: 'none', color: colors.arrow };
    const iconSx = { fontSize: plan.arrow * 0.6 };
    const columnSx = { flex: '1 1 0', minWidth: 0, textAlign: 'center' as const };
    return (
        <Box
            ref={sheet}
            data-month-sheet=""
            onPointerDownCapture={() => {
                lastInput.current = Date.now();
            }}
            onKeyDownCapture={() => {
                lastInput.current = Date.now();
            }}
            // A screen reader activates a day with a click alone, without a pointer.
            onClickCapture={() => {
                lastInput.current = Date.now();
            }}
            sx={{ width, height, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}
        >
            {probes}
            <WayBack
                away={away}
                lastInputRef={lastInput}
                onBack={backToHome}
            />
            <Box sx={{ height: plan.head, flex: 'none', display: 'flex', alignItems: 'center' }}>
                <Box
                    sx={{
                        flex: '1 1 0',
                        minWidth: 0,
                        fontSize: plan.title,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {title}
                </Box>
                <Button
                    data-sheet-heute=""
                    variant="text"
                    disableRipple={reducedMotion}
                    aria-disabled={today === undefined || undefined}
                    onClick={goHeute}
                    sx={{
                        flex: 'none',
                        width: plan.heuteWidth,
                        minWidth: 0,
                        height: plan.arrow,
                        p: 0,
                        fontSize: plan.heute,
                        textTransform: 'none',
                        color: colors.heute,
                        visibility: shown === homeMonth ? 'hidden' : 'visible',
                        ...(today === undefined && { cursor: 'default', color: 'action.disabled' }),
                    }}
                >
                    {translate('datetime_monatsblatt_heute')}
                </Button>
                <IconButton
                    data-sheet-page="back"
                    aria-label={translate('datetime_monatsblatt_zurueck')}
                    disableRipple={reducedMotion}
                    onClick={() => page(shown - 1)}
                    sx={arrowSx}
                >
                    <ChevronLeft sx={iconSx} />
                </IconButton>
                <IconButton
                    data-sheet-page="forward"
                    aria-label={translate('datetime_monatsblatt_vor')}
                    disableRipple={reducedMotion}
                    onClick={() => page(shown + 1)}
                    sx={arrowSx}
                >
                    <ChevronRight sx={iconSx} />
                </IconButton>
            </Box>
            <Box
                role="grid"
                aria-label={title}
                onKeyDown={onKeyDown}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                    swipeStart.current = undefined;
                }}
                sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', minHeight: 0, touchAction: 'pan-y' }}
            >
                <Box
                    role="row"
                    sx={{ display: 'flex', height: plan.weekdayRow, flex: 'none', alignItems: 'center' }}
                >
                    {weekNumbers && (
                        <Box
                            role="columnheader"
                            sx={{ ...columnSx, fontSize: plan.weekday, color: colors.label }}
                        >
                            {translate('datetime_kw', '').trim()}
                        </Box>
                    )}
                    {weekOrder(weekStart).map(weekday => (
                        <Box
                            key={weekday}
                            role="columnheader"
                            aria-label={weekdayName(weekday, lang, 'lang')}
                            sx={{
                                ...columnSx,
                                fontSize: plan.weekday,
                                color: colors.label,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                            }}
                        >
                            {weekdayName(weekday, lang, plan.narrowWeekdays ? 'schmal' : 'kurz')}
                        </Box>
                    ))}
                </Box>
                <Box
                    key={shown}
                    data-sheet-weeks=""
                    sx={{
                        flex: '1 1 auto',
                        display: 'flex',
                        flexDirection: 'column',
                        animation:
                            slide && !reducedMotion
                                ? `${SLIDES[slide]} ${theme.transitions.duration.short}ms ${theme.transitions.easing.easeOut}`
                                : 'none',
                    }}
                >
                    {model.weeks.map((week, row) => (
                        <Box
                            key={week}
                            role="row"
                            sx={{ display: 'flex', height: plan.cellHeight, flex: 'none' }}
                        >
                            {weekNumbers && (
                                <Box
                                    role="rowheader"
                                    aria-label={translate('datetime_vorlesen_kalenderwoche', String(week))}
                                    sx={{
                                        ...columnSx,
                                        alignSelf: 'center',
                                        fontSize: plan.weekday,
                                        color: colors.label,
                                        fontVariantNumeric: 'tabular-nums',
                                    }}
                                >
                                    {week}
                                </Box>
                            )}
                            {model.days.slice(row * 7, row * 7 + 7).map(sheetDay => (
                                <DayCell
                                    key={sheetDay.day}
                                    sheetDay={sheetDay}
                                    info={dayInfo?.(sheetDay.day)}
                                    selection={selection}
                                    viewed={viewed}
                                    focused={sheetDay.day === focusDay}
                                    plan={plan}
                                    colors={colors}
                                    lang={lang}
                                    onDay={onDay}
                                    onFocus={setFocus}
                                    moons={moons}
                                />
                            ))}
                        </Box>
                    ))}
                </Box>
            </Box>
        </Box>
    );
}
