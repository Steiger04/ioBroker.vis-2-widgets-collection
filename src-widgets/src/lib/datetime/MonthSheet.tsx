/**
 * The Monatsblatt (ADR-0135 with its Nachträge): the family's own grid of six weeks for Kalender and Zeitraum,
 * not MUI's DateCalendar — today in the zone of the widget, the Kalenderwoche after ISO, its measures by the Maßstab.
 *
 * @module lib/datetime/MonthSheet
 * @remarks
 * The type hands in, per day, its Terminmarke, Feiertag name, lock and words for a screen reader; besides the
 * Auswahl (none, one day, a range with an open end), the viewed day, the home month and `onDay`. The sheet draws,
 * pages and comes back; what a tap means is the type's. It opens no picker surface and loads no picker code.
 * Model: `lib/datetime/monthModel`; measures: `lib/datetime/monthSheetPlan`; tones: `lib/datetime/monthSheetColors`.
 */
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Box, Button, IconButton, useTheme } from '@mui/material';
import { useContext, useMemo, useState, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import { translate } from '../translate';
import { useReducedMotion } from '../widgetFamily/motion';
import { calendarDayOf, dateOf } from './calendarDay';
import { formatterOf } from './formatters';
import { homeMonthOf, monthModel, monthOf, type Month, type SheetDay } from './monthModel';
import { monthSheetColors, type MonthSheetColors } from './monthSheetColors';
import { monthSheetPlan, type MonthSheetPlan } from './monthSheetPlan';
import { useNowReading } from './now';
import { useOwnTextColour } from './ownTextColour';
import { useTextWidths, type MeasuredTexts } from './textWidths';
import { weekdayName, weekOrder } from './weekdays';
import { deviceZone } from './zones';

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

/** The full date of a day, „Mittwoch, 9. Dezember 2026“. */
const dateNameOf = (day: number, lang: string): string =>
    formatterOf(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        dateOf(day),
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
}

/**
 * One day of the sheet: a cell of the grid with its button, the band beneath, disc, ring, number and Terminmarke.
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
    const label = [
        dateNameOf(day, lang),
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
            }}
        >
            {band && (
                <Box
                    data-mark="band"
                    data-band={band}
                    sx={{
                        position: 'absolute',
                        top: (plan.cellHeight - plan.disc) / 2,
                        height: plan.disc,
                        left: band === 'start' ? '50%' : 0,
                        right: band === 'end' ? '50%' : 0,
                        borderRadius: 0,
                        bgcolor: colors.tint.surface,
                    }}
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

    const measured = useMemo<MeasuredTexts<'weekdayShort' | 'heute'>>(
        () => ({
            weekdayShort: { texts: () => weekOrder(0).map(d => weekdayName(d, lang, 'kurz')), font: 12, fixed: 2.2 },
            heute: { texts: () => [translate('datetime_monatsblatt_heute')], font: 13, fixed: 3.2 },
        }),
        [lang],
    );
    const { textWidths, probes } = useTextWidths(measured);
    const plan = monthSheetPlan({ width, height, weekNumbers, textWidths });
    const model = useMemo(() => monthModel(shown, weekStart, today), [shown, weekStart, today]);
    const title = titleOf(shown, lang);

    const chosen = chosenOf(selection);
    const inShown = (day: number | undefined): day is number => day !== undefined && monthOf(day) === shown;
    const focusDay = inShown(chosen)
        ? chosen
        : inShown(today)
          ? today
          : model.days.find(({ foreign }) => !foreign)!.day;

    /** Shows a month: the home month is no page of its own, the sheet follows it again. */
    const show = (month: Month): void => setPaged(month === homeMonth ? undefined : month);
    const todayMonth = today === undefined ? undefined : monthOf(today);
    const goHeute = (): void => {
        if (todayMonth !== undefined) {
            show(todayMonth !== shown ? todayMonth : homeMonth);
        }
    };

    const arrowSx = { width: plan.arrow, height: plan.arrow, flex: 'none', color: colors.arrow };
    const iconSx = { fontSize: plan.arrow * 0.6 };
    const columnSx = { flex: '1 1 0', minWidth: 0, textAlign: 'center' as const };
    return (
        <Box
            data-month-sheet=""
            sx={{ width, height, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}
        >
            {probes}
            <Box sx={{ height: plan.head, flex: 'none', display: 'flex', alignItems: 'center' }}>
                <IconButton
                    data-sheet-page="back"
                    aria-label={translate('datetime_monatsblatt_zurueck')}
                    disableRipple={reducedMotion}
                    onClick={() => show(shown - 1)}
                    sx={arrowSx}
                >
                    <ChevronLeft sx={iconSx} />
                </IconButton>
                <Box
                    sx={{
                        flex: '1 1 0',
                        minWidth: 0,
                        textAlign: 'center',
                        fontSize: plan.title,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {title}
                </Box>
                <IconButton
                    data-sheet-page="forward"
                    aria-label={translate('datetime_monatsblatt_vor')}
                    disableRipple={reducedMotion}
                    onClick={() => show(shown + 1)}
                    sx={arrowSx}
                >
                    <ChevronRight sx={iconSx} />
                </IconButton>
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
            </Box>
            <Box
                role="grid"
                aria-label={title}
                sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', minHeight: 0 }}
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
                    sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}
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
                                />
                            ))}
                        </Box>
                    ))}
                </Box>
            </Box>
        </Box>
    );
}
