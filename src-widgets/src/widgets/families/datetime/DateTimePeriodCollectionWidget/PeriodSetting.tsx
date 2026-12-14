/**
 * The Stellfläche of the Zeitraum (ADR-0138 Nr. 3, 6, 8): for Kalendertage the heads Von and Bis and the Monatsblatt
 * with its band; for Zeitpunkte the same and the time of the pressed end by steps; for Tageszeiten no sheet and no
 * heads, Von and Bis by steps side by side and the Wochentag keys below. In every Art the Dauer-Pillen and the hint
 * line close it — drawn inside the family's dialog hull, which its content box comes from.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/PeriodSetting
 * @remarks
 * Only drawing: what a head, a day, a pill or an action of the hint line does is the content's (`PeriodContent`),
 * which holds the Offene Eingabe above the stages. The hint line carries the widget's one live region while the
 * Stellfläche is open (the dialog hides everything behind it from assistive technology), so the hint line is the live
 * region (ADR-0143 Nr. 7). Heads are toggle buttons in the Bedienakzent; the head of an end the Offene Eingabe holds
 * says „nicht gespeichert“ with a dashed outline; the end at fault takes the palette's error outline.
 */
import { Box, Button, ButtonBase } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { ReactElement } from 'react';

import useContentBox from '@/core/widget/useContentBox';
import MonthSheet, { type SheetDayInfo, type SheetSelection } from '@/widgets/families/datetime/shared/MonthSheet';
import TimeSetter, { type TimeHold, type TimeSetterValue } from '@/widgets/families/datetime/shared/TimeSetter';
import type { TimeText } from '@/widgets/families/datetime/shared/timeAndDate';
import WeekdayKeys, { weekdayKeysNeed } from '@/widgets/families/datetime/shared/WeekdayKeys';
import { themeSpacingPx } from '@/core/theme/themeSpacing';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { stellmeldungErrorColour } from '@/widgets/families/datetime/shared/stellmeldung';
import { StellwertLiveRegion, type StellwertWriting } from '@/widgets/families/datetime/shared/stellwerte';
import { translate } from '@/core/util/translate';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import PillRow, { type Pill } from '@/widgets/families/shared/PillRow';
import { pillSizes } from '@/widgets/families/shared/pillSizes';
import type { EndKey } from './periodInput';
import { SETTING_DESIGN, SETTING_SHEET, settingRest, type SettingArrangement, type SettingParts } from './periodPlan';
import DialogScroll from '@/widgets/families/shared/DialogScroll';
import { measuredBoxOf, type MeasuredBox } from '@/widgets/families/shared/stageRule';

const S = SETTING_DESIGN;

/** A head as the Stellfläche shows it. */
export interface HeadView {
    readonly key: EndKey;
    readonly caption: string;
    /** Its value as the field shows it. */
    readonly text: string;
    /** Its value as a screen reader reads it: whole. */
    readonly said: string;
    readonly pressed: boolean;
    /** The Offene Eingabe holds it: „nicht gespeichert“, dashed. */
    readonly open: boolean;
    /** `error`: the end at fault; `neutral`: nicht gesetzt. */
    readonly tone: 'value' | 'neutral' | 'error';
    /** Its Stellwert cannot be written: the head presses nothing. */
    readonly locked: boolean;
}

/** One action of the hint line. */
export interface HintAction {
    readonly key: string;
    readonly label: string;
    readonly onClick: () => void;
}

/** The hint line: its text, tone and actions. */
export interface HintView {
    readonly text: string;
    readonly tone: 'usual' | 'error';
    readonly actions: readonly HintAction[];
}

/** The heads and the Monatsblatt of Kalendertage and Zeitpunkte. */
export interface SheetView {
    readonly heads: readonly HeadView[];
    readonly onPress: (key: EndKey) => void;
    readonly selection: SheetSelection;
    /** A day of the home month: the pressed end; none: today's month. */
    readonly home: number | undefined;
    readonly dayInfo: (day: number) => SheetDayInfo | undefined;
    readonly onDay: (day: number) => void;
    readonly onPaged: (title: string) => void;
}

/** One Uhrzeit-Steller: the time of an end by steps. */
export interface SetterView {
    readonly key: EndKey;
    /** Its caption over it (Tageszeiten, which have no heads). */
    readonly caption: string;
    readonly value: TimeSetterValue;
    /** Where the first step starts without a readable value, minutes after midnight. */
    readonly start: number;
    /** A lower bound in minutes after midnight („Vergangenheit sperren“). */
    readonly min?: number;
    /** Locked for a while: loading, a sequence running, the zone unknown. */
    readonly locked: boolean;
    /** The Offene Eingabe holds it: „nicht gespeichert“, dashed. */
    readonly open: boolean;
    /** `error`: the end at fault. */
    readonly tone: 'value' | 'neutral' | 'error';
    /** The end set to a final Tageszeit by the Uhrzeit-Steller. */
    readonly onSet: (minutes: number) => void;
    /** Where the Uhrzeit-Steller keeps a press or hold, read by the content. */
    readonly hold: TimeHold;
}

/** The Wochentag keys of Tageszeiten, while a Wochentage state is bound and writable. */
export interface WeekdaysView {
    readonly days: readonly number[];
    /** The longest short name of a day in em of the pill's font: each key has room for it. */
    readonly name: number;
    readonly locked: boolean;
    readonly onChange: (days: number[]) => void;
}

/** What the Uhrzeit-Steller are drawn by. */
export interface SetterSettings {
    /** The Minutenschritt. */
    readonly step: number;
    /** The stored `stundenformat`. */
    readonly hours: unknown;
    readonly lang: string;
    readonly textWidths: TextWidths<TimeText>;
}

/** Props of {@link PeriodSetting}. */
export interface PeriodSettingProps {
    /** The heads and the sheet; none for Tageszeiten. */
    readonly sheet?: SheetView;
    /** The Uhrzeit-Steller: the pressed end's for Zeitpunkte, Von and Bis for Tageszeiten, none for Kalendertage. */
    readonly setters: readonly SetterView[];
    readonly setterSettings: SetterSettings;
    readonly weekdays?: WeekdaysView;
    readonly weekStart: number;
    readonly pills?: { readonly pills: readonly Pill[]; readonly locked: boolean; readonly label: string };
    readonly hint: HintView | undefined;
    /** The widget's writing, whose live region the hint line carries. */
    readonly writing: StellwertWriting;
    /** The dialog's name: the scrolling area's too. */
    readonly label: string;
    /** The spacing the dialog keeps beside its area, in px. */
    readonly inset: number;
}

/** The sizes of the pill row at Maßstab 1. */
const PILL_SIZES = pillSizes(1);

/**
 * One head: a toggle button with its caption, its value and, while the Offene Eingabe holds it, „nicht gespeichert“.
 *
 * @param props - Component props.
 * @param props.head - What it shows.
 * @param props.onPress - Presses it.
 * @returns The head.
 */
function Head({ head, onPress }: { readonly head: HeadView; readonly onPress: (key: EndKey) => void }): ReactElement {
    const theme = useTheme();
    const accent = useAccentColors();
    const { line, label } = useNeutralColors();
    const error = stellmeldungErrorColour(theme);
    const notSaved = translate('datetime_zeitraum_nicht_gespeichert');
    const outline = head.tone === 'error' ? error : head.pressed ? accent.line : line;
    return (
        <ButtonBase
            data-period-head={head.key}
            data-period-head-state={head.open ? 'open' : head.tone === 'error' ? 'error' : undefined}
            aria-pressed={head.pressed}
            aria-disabled={head.locked || undefined}
            aria-label={[head.caption, head.said, head.open && notSaved].filter(Boolean).join(', ')}
            onClick={head.locked ? undefined : () => onPress(head.key)}
            sx={{
                display: 'block',
                textAlign: 'left',
                minWidth: 0,
                height: S.head,
                boxSizing: 'border-box',
                padding: `${S.headPad}px`,
                borderRadius: 1,
                borderWidth: head.pressed ? 2 : 1,
                borderStyle: head.open ? 'dashed' : 'solid',
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: accent.line, outlineOffset: 2 },
            }}
            style={{ borderColor: outline, background: head.pressed ? accent.surface : undefined }}
        >
            <Box
                component="span"
                sx={{ display: 'flex', gap: 1, fontSize: S.caption, lineHeight: S.captionLine }}
                style={{ color: head.pressed ? accent.text : label }}
            >
                <Box
                    component="span"
                    sx={{ flex: 'none' }}
                >
                    {head.caption}
                </Box>
                <Box
                    component="span"
                    data-period-head-open=""
                    sx={{
                        flex: '1 1 0',
                        minWidth: 0,
                        textAlign: 'right',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        visibility: head.open ? 'visible' : 'hidden',
                    }}
                >
                    {notSaved}
                </Box>
            </Box>
            <Box
                component="span"
                sx={{
                    display: 'block',
                    fontSize: S.value,
                    lineHeight: S.valueLine,
                    minHeight: `${S.value * S.valueLine}px`,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                }}
                style={{ color: head.pressed ? accent.text : head.tone === 'neutral' ? label : undefined }}
            >
                {head.text}
            </Box>
        </ButtonBase>
    );
}

/**
 * One Uhrzeit-Steller with its caption: for Tageszeiten the caption says the end and, while the Offene Eingabe holds
 * it, „nicht gespeichert“ with a dashed outline; for Zeitpunkte the pressed head says that already.
 *
 * @param props - Component props.
 * @param props.setter - What it shows and does.
 * @param props.settings - What it is drawn by.
 * @param props.captioned - Whether it stands with its caption and outline (Tageszeiten).
 * @returns The Steller.
 */
function Setter({
    setter,
    settings,
    captioned,
}: {
    readonly setter: SetterView;
    readonly settings: SetterSettings;
    readonly captioned: boolean;
}): ReactElement {
    const theme = useTheme();
    const { line, label } = useNeutralColors();
    // The time set is a value: its digits take the Werttext, as the Wecker's do.
    const werttext = useWerttext();
    const steller = (
        <TimeSetter
            value={setter.value}
            start={setter.start}
            step={settings.step}
            {...(setter.min !== undefined && { min: setter.min })}
            hours={settings.hours}
            lang={settings.lang}
            sizes={{
                key: S.setterKey,
                neighbour: S.setterIcon,
                digits: S.setterDigits,
                period: S.setterPeriod,
                line: S.setterLine,
            }}
            textWidths={settings.textWidths}
            locked={setter.locked}
            onSet={setter.onSet}
            hold={setter.hold}
        />
    );
    if (!captioned) {
        return (
            <Box
                data-period-setter={setter.key}
                sx={{ display: 'flex', justifyContent: 'center', color: werttext }}
            >
                {steller}
            </Box>
        );
    }
    const notSaved = translate('datetime_zeitraum_nicht_gespeichert');
    return (
        <Box
            role="group"
            aria-label={[setter.caption, setter.open && notSaved].filter(Boolean).join(', ')}
            data-period-setter={setter.key}
            data-period-setter-state={setter.open ? 'open' : setter.tone === 'error' ? 'error' : undefined}
            sx={{
                minWidth: 0,
                boxSizing: 'border-box',
                padding: `${S.headPad}px`,
                borderRadius: 1,
                borderWidth: 1,
                borderStyle: setter.open ? 'dashed' : 'solid',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
            }}
            style={{ borderColor: setter.tone === 'error' ? stellmeldungErrorColour(theme) : line }}
        >
            <Box
                component="span"
                sx={{ display: 'flex', gap: 1, width: '100%', fontSize: S.caption, lineHeight: S.captionLine }}
                style={{ color: label }}
            >
                <Box
                    component="span"
                    sx={{ flex: 'none' }}
                >
                    {setter.caption}
                </Box>
                <Box
                    component="span"
                    sx={{
                        flex: '1 1 0',
                        minWidth: 0,
                        textAlign: 'right',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        visibility: setter.open ? 'visible' : 'hidden',
                    }}
                >
                    {notSaved}
                </Box>
            </Box>
            <Box sx={{ color: setter.tone === 'neutral' ? label : werttext }}>{steller}</Box>
        </Box>
    );
}

/**
 * The hint line: the cause and the next step, a failed write, a conflict — and the widget's live region.
 *
 * @param props - Component props.
 * @param props.hint - What it says.
 * @param props.writing - The widget's writing.
 * @returns The line.
 */
function HintLine({
    hint,
    writing,
}: {
    readonly hint: HintView | undefined;
    readonly writing: StellwertWriting;
}): ReactElement {
    const theme = useTheme();
    return (
        <Box
            data-period-hint=""
            sx={{ height: S.hint, flex: 'none', display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}
        >
            <Box
                data-period-hint-text=""
                sx={{
                    flex: '1 1 0',
                    minWidth: 0,
                    fontSize: S.hintText,
                    lineHeight: S.hintLine,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                }}
                style={{ color: hint?.tone === 'error' ? stellmeldungErrorColour(theme) : undefined }}
            >
                {hint?.text}
            </Box>
            {hint?.actions.map(action => (
                <Button
                    key={action.key}
                    data-period-hint-action={action.key}
                    variant="text"
                    size="small"
                    onClick={action.onClick}
                    sx={{ flex: 'none', textTransform: 'none', minWidth: 0 }}
                >
                    {action.label}
                </Button>
            ))}
            <StellwertLiveRegion writing={writing} />
        </Box>
    );
}

/**
 * The Stellfläche: below each other, or — in a box wider than tall — the sheet left and heads, Steller, pills and
 * hint line right (ADR-0122 Nachtrag „the types one operates“ Nr. 6). The sheet takes the room the rest leaves, down
 * to its lower bound; below it the content scrolls.
 *
 * @param props - Component props, see {@link PeriodSettingProps}.
 * @returns Its content, sized by the dialog's content box.
 */
export default function PeriodSetting(props: PeriodSettingProps): ReactElement | null {
    const { sheet, setters, setterSettings, weekdays, weekStart, pills, hint, writing, label, inset } = props;
    const theme = useTheme();
    const area = measuredBoxOf(useContentBox());
    if (!area) {
        return null;
    }
    const spacing = themeSpacingPx(theme, 1);
    const form = weekdayKeysNeed('row', PILL_SIZES, spacing, weekdays?.name).width <= area.width ? 'row' : 'split';
    const parts: SettingParts = {
        sheet: sheet !== undefined,
        setter: sheet !== undefined && setters.length > 0,
        weekdays: weekdays ? weekdayKeysNeed(form, PILL_SIZES, spacing, weekdays.name).height : 0,
        pills: pills !== undefined,
    };
    // The sheet left only where it keeps its least width beside the column.
    const arrangement: SettingArrangement =
        sheet && area.width > area.height && area.width >= SETTING_SHEET.least.width + S.gap + S.column
            ? 'beside'
            : 'stacked';
    const rest = settingRest(parts);
    const least = SETTING_SHEET.least.height;
    const heightIn = (): number =>
        arrangement === 'beside' ? Math.max(rest - S.gap, least) : rest + (sheet ? least : 0);
    const pillRow = pills ? (
        <PillRow
            pills={pills.pills}
            label={pills.label}
            sizes={PILL_SIZES}
            locked={pills.locked}
        />
    ) : null;
    const hintLine = (
        <HintLine
            hint={hint}
            writing={writing}
        />
    );
    const heads = sheet ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${S.gap}px`, flex: 'none' }}>
            {sheet.heads.map(head => (
                <Head
                    key={head.key}
                    head={head}
                    onPress={sheet.onPress}
                />
            ))}
        </Box>
    ) : null;
    const pressedSetter = setters.map(setter => (
        <Setter
            key={setter.key}
            setter={setter}
            settings={setterSettings}
            captioned={false}
        />
    ));
    const monthSheet = (box: MeasuredBox): ReactElement | null =>
        sheet ? (
            <MonthSheet
                width={box.width}
                height={box.height}
                weekStart={weekStart}
                selection={sheet.selection}
                home={sheet.home}
                dayInfo={sheet.dayInfo}
                onDay={sheet.onDay}
                onPaged={sheet.onPaged}
            />
        ) : null;
    const column = { display: 'flex', flexDirection: 'column', gap: `${S.gap}px`, minWidth: 0 } as const;
    const layout = ({ width, height }: MeasuredBox): ReactElement => {
        if (arrangement === 'beside') {
            const sheetWidth = Math.max(0, width - S.gap - S.column);
            return (
                <Box sx={{ width, height, display: 'flex', gap: `${S.gap}px` }}>
                    {monthSheet({ width: sheetWidth, height })}
                    <Box sx={{ ...column, width: S.column, flex: 'none' }}>
                        {heads}
                        {pressedSetter}
                        <Box sx={{ flex: '1 1 0' }} />
                        {pillRow}
                        {hintLine}
                    </Box>
                </Box>
            );
        }
        if (sheet) {
            return (
                <Box sx={{ ...column, width, height }}>
                    {heads}
                    {monthSheet({ width, height: Math.max(0, height - rest) })}
                    {pressedSetter}
                    {pillRow}
                    {hintLine}
                </Box>
            );
        }
        return (
            <Box sx={{ ...column, width, height }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${S.gap}px`, flex: 'none' }}>
                    {setters.map(setter => (
                        <Setter
                            key={setter.key}
                            setter={setter}
                            settings={setterSettings}
                            captioned
                        />
                    ))}
                </Box>
                {weekdays ? (
                    <WeekdayKeys
                        days={weekdays.days}
                        start={weekStart}
                        lang={setterSettings.lang}
                        sizes={PILL_SIZES}
                        form={form}
                        locked={weekdays.locked}
                        onChange={weekdays.onChange}
                    />
                ) : null}
                <Box sx={{ flex: '1 1 0' }} />
                {pillRow}
                {hintLine}
            </Box>
        );
    };
    return (
        <Box
            data-period-setting={arrangement}
            // The dialog lies in a portal outside the card: the theme's font, not the page's.
            sx={{ height: '100%', fontFamily: theme.typography.fontFamily }}
        >
            <DialogScroll
                area={area}
                heightIn={heightIn}
                spacing={inset}
                label={label}
            >
                {layout}
            </DialogScroll>
        </Box>
    );
}
