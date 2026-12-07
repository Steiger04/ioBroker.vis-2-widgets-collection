/**
 * The Stellfläche of the Zeitraum for Kalendertage (ADR-0138 Nr. 3, 8): the heads Von and Bis, the Monatsblatt with
 * its band, the Dauer-Pillen and the hint line — drawn inside the family's dialog hull, which its content box comes
 * from.
 *
 * @module DateTimePeriodCollectionWidget/PeriodSetting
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

import useContentBox from '../hooks/useContentBox';
import MonthSheet, { type SheetDayInfo, type SheetSelection } from '../lib/datetime/MonthSheet';
import { stellmeldungErrorColour } from '../lib/datetime/stellmeldung';
import { StellwertLiveRegion, type StellwertWriting } from '../lib/datetime/stellwerte';
import { translate } from '../lib/translate';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import PillRow, { type Pill } from '../lib/widgetFamily/PillRow';
import { pillSizes } from '../lib/widgetFamily/pillSizes';
import type { EndKey } from './periodInput';
import { SETTING_DESIGN } from './periodPlan';

const S = SETTING_DESIGN;

/** A head as the Stellfläche shows it. */
export interface HeadView {
    readonly key: EndKey;
    readonly caption: string;
    /** Its value as the field shows it. */
    readonly text: string;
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

/** Props of {@link PeriodSetting}. */
export interface PeriodSettingProps {
    readonly heads: readonly HeadView[];
    readonly onPress: (key: EndKey) => void;
    readonly weekStart: number;
    readonly selection: SheetSelection;
    /** A day of the home month: the pressed end; none: today's month. */
    readonly home: number | undefined;
    readonly dayInfo: (day: number) => SheetDayInfo | undefined;
    readonly onDay: (day: number) => void;
    readonly onPaged: (title: string) => void;
    readonly pills?: { readonly pills: readonly Pill[]; readonly locked: boolean; readonly label: string };
    readonly hint: HintView | undefined;
    /** The widget's writing, whose live region the hint line carries. */
    readonly writing: StellwertWriting;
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
            aria-label={[head.caption, head.text, head.open && notSaved].filter(Boolean).join(', ')}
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
 * The Stellfläche for Kalendertage.
 *
 * @param props - Component props, see {@link PeriodSettingProps}.
 * @returns Its content, sized by the dialog's content box.
 */
export default function PeriodSetting(props: PeriodSettingProps): ReactElement | null {
    const { heads, onPress, weekStart, selection, home, dayInfo, onDay, onPaged, pills, hint, writing } = props;
    const theme = useTheme();
    const { width, height } = useContentBox();
    if (!width || !height) {
        return null;
    }
    const sheetHeight = Math.max(0, height - S.head - S.hint - 2 * S.gap - (pills ? PILL_SIZES.height + S.gap : 0));
    return (
        <Box
            data-period-setting=""
            // The dialog lies in a portal outside the card: the theme's font, not the page's.
            sx={{
                width,
                height,
                display: 'flex',
                flexDirection: 'column',
                gap: `${S.gap}px`,
                fontFamily: theme.typography.fontFamily,
            }}
        >
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${S.gap}px`, flex: 'none' }}>
                {heads.map(head => (
                    <Head
                        key={head.key}
                        head={head}
                        onPress={onPress}
                    />
                ))}
            </Box>
            <MonthSheet
                width={width}
                height={sheetHeight}
                weekStart={weekStart}
                selection={selection}
                home={home}
                dayInfo={dayInfo}
                onDay={onDay}
                onPaged={onPaged}
            />
            {pills ? (
                <PillRow
                    pills={pills.pills}
                    label={pills.label}
                    sizes={PILL_SIZES}
                    locked={pills.locked}
                />
            ) : null}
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
        </Box>
    );
}
