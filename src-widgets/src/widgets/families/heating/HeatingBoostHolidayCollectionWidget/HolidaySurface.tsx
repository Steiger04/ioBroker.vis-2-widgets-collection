/**
 * The Urlaub surface of Boost und Urlaub: an Erhöhte Fläche with the switch, the status line, VON and
 * BIS, the pills that set BIS and the Stepper-Leiste of the Urlaub's temperature (stage-3 spec „Boost
 * und Urlaub (Typ)“, „Farbregel“; ADR-0122 and ADR-0124 Nachträge 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/HolidaySurface
 * @remarks
 * Draws what the content hands it, writes nothing itself:
 * - **Switch** (MUI `Switch`) in the Bedienakzent, on while Urlaub is active (running or geplant);
 *   locked where it may not be toggled now, the reason beside it.
 * - **Status line** „Geplant ab … bis …“, „Läuft bis …“, else none.
 * - **VON / BIS** as date-time fields (MUI X `DateTimePicker`, only value, change, earliest time and
 *   the 12-hour clock by language; month and weekday names and the pickers' texts in the vis-2
 *   language, `widgets/families/heating/HeatingBoostHolidayCollectionWidget/pickerLocale`) on the surface; inside the Mini-Dialog the mobile form
 *   (`MobileDateTimePicker`, ADR-0122 Nachtrag 2026-11-29), elsewhere the responsive picker, whose
 *   mobile form opens on a touch device.
 * - **Pills** (`widgets/families/shared/PillRow`) set BIS; the one matching BIS in the Bedienakzent.
 * - **Temperature** on a Stepper-Leiste (`widgets/families/heating/shared/StepperBar`) with bare Bedienakzent signs.
 *
 * Without fields to fill (the surface only shows), only the switch and the status line remain. Sizes
 * come from the type's plan (`boostHolidayStages`); the surface sets none of its own.
 */
import { Box, Switch, Typography } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { MobileDateTimePicker } from '@mui/x-date-pickers/MobileDateTimePicker';
import { useContext, type ReactElement } from 'react';

import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import { pickerLocale } from './pickerLocale';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import PillRow, { type Pill } from '@/widgets/families/shared/PillRow';
import { SetpointStepButton } from '@/widgets/families/heating/shared/SetpointStepButton';
import StepperBar from '@/widgets/families/heating/shared/StepperBar';
import type { PillSizes } from '@/widgets/families/shared/pillSizes';
import type { HolidaySizes } from './boostHolidayStages';

/** One date-time field: its time, its earliest time, and its change; none to only show. */
export interface HolidayTimeField {
    readonly value: number | undefined;
    readonly min: number;
    readonly onChange?: (time: number) => void;
}

/** Props of {@link HolidaySurface}. */
export interface HolidaySurfaceProps {
    /** Urlaub is active (running or geplant): the switch is on. */
    readonly active: boolean;
    /** The switch's change; none while it may not be toggled now. */
    readonly onToggle?: (on: boolean) => void;
    /** The status line; none without one. */
    readonly status?: string;
    /** Why the switch stays locked; none without a reason. */
    readonly problem?: string;
    /** The fields to fill; none where the surface only shows. */
    readonly draft?: {
        /** VON; none without a writable Beginn. */
        readonly begin?: HolidayTimeField;
        readonly end: HolidayTimeField;
        readonly pills: readonly Pill[];
        /** The temperature's text and its steps; a step without its action is locked. */
        readonly temperature: { readonly text: string; readonly down?: () => void; readonly up?: () => void };
    };
    /** The 12-hour clock (by the host language). */
    readonly ampm: boolean;
    /** The vis-2 language: the pickers' month and weekday names and texts. */
    readonly lang: string;
    /** The translated texts. */
    readonly texts: {
        readonly title: string;
        readonly begin: string;
        readonly end: string;
        readonly pills: string;
        readonly temperature: string;
    };
    readonly sizes: HolidaySizes;
    readonly pillSizes: PillSizes;
}

/**
 * One date-time field: the mobile form inside the Mini-Dialog, else the responsive picker.
 *
 * @param props - Component props.
 * @param props.field - Its time, earliest time and change.
 * @param props.label - Its label.
 * @param props.ampm - The 12-hour clock.
 * @param props.name - The test hook `data-heating-holiday-field`.
 * @returns The field.
 */
function TimeField({
    field,
    label,
    ampm,
    name,
}: {
    field: HolidayTimeField;
    label: string;
    ampm: boolean;
    name: 'begin' | 'end';
}): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    const Picker = inDialog ? MobileDateTimePicker : DateTimePicker;
    const { onChange } = field;
    // The resting outline is a Neutralstufe line on the surface beneath; hover, focus, error and
    // disabled keep the picker's own colours (their selectors outrank this one).
    const { line } = useNeutralColors();
    return (
        <Box
            data-heating-holiday-field={name}
            sx={{ minWidth: 0 }}
        >
            <Picker
                label={label}
                value={field.value === undefined ? null : new Date(field.value)}
                minDateTime={new Date(field.min)}
                ampm={ampm}
                disabled={!onChange}
                onChange={date => {
                    const time = date?.getTime();
                    if (onChange && time !== undefined && Number.isFinite(time)) {
                        onChange(time);
                    }
                }}
                slotProps={{
                    textField: {
                        size: 'small',
                        fullWidth: true,
                        sx: { '& .MuiPickersOutlinedInput-notchedOutline': { borderColor: line } },
                    },
                }}
            />
        </Box>
    );
}

/**
 * The Urlaub surface.
 *
 * @param props - Component props, see {@link HolidaySurfaceProps}.
 * @param props.active - Whether the switch is on.
 * @param props.onToggle - The switch's change.
 * @param props.status - The status line.
 * @param props.problem - Why the switch stays locked.
 * @param props.draft - The fields to fill.
 * @param props.ampm - The 12-hour clock.
 * @param props.lang - The vis-2 language.
 * @param props.texts - The translated texts.
 * @param props.sizes - The surface's sizes.
 * @param props.pillSizes - The pills' sizes.
 * @returns The surface.
 */
export default function HolidaySurface({
    active,
    onToggle,
    status,
    problem,
    draft,
    ampm,
    lang,
    texts,
    sizes,
    pillSizes,
}: HolidaySurfaceProps): ReactElement {
    const quiet = useNeutralColors();
    const { label } = quiet.raised.first;
    const accent = useAccentColors();
    const value = useWerttext('second');
    return (
        <Box
            data-heating-surface="holiday"
            sx={{
                flex: 1,
                minWidth: 0,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.gapUnits,
                p: sizes.padUnits,
                borderRadius: `${sizes.radius}px`,
                bgcolor: quiet.raised.first.surface,
                minHeight: 0,
                overflow: 'hidden',
                // The Stepper-Leiste lays its surface beneath its content inside this context.
                isolation: 'isolate',
            }}
        >
            <OnRaisedSurface level="first">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                        component="span"
                        sx={{ flex: 1, fontSize: sizes.title, fontWeight: 600, color: label }}
                    >
                        {texts.title}
                    </Typography>
                    <Switch
                        checked={active}
                        disabled={!onToggle}
                        onChange={(_event, on) => onToggle?.(on)}
                        slotProps={{ input: { 'aria-label': texts.title } }}
                        data-heating-holiday-switch={active ? 'on' : 'off'}
                        sx={{
                            '& .MuiSwitch-switchBase.Mui-checked': { color: accent.line },
                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                                bgcolor: accent.line,
                            },
                        }}
                    />
                </Box>
                {status ? (
                    <Typography
                        component="span"
                        data-heating-holiday-status=""
                        sx={{ fontSize: sizes.status, color: label }}
                    >
                        {status}
                    </Typography>
                ) : null}
                {draft ? (
                    <LocalizationProvider
                        dateAdapter={AdapterDateFns}
                        {...pickerLocale(lang)}
                    >
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: draft.begin ? '1fr 1fr' : '1fr',
                                gap: sizes.gapUnits,
                            }}
                        >
                            {draft.begin ? (
                                <TimeField
                                    field={draft.begin}
                                    label={texts.begin}
                                    ampm={ampm}
                                    name="begin"
                                />
                            ) : null}
                            <TimeField
                                field={draft.end}
                                label={texts.end}
                                ampm={ampm}
                                name="end"
                            />
                        </Box>
                        <PillRow
                            pills={draft.pills}
                            label={texts.pills}
                            sizes={pillSizes}
                        />
                        <Box data-heating-holiday-temperature="">
                            <StepperBar
                                dimmed={false}
                                height={sizes.stepper}
                                radius={sizes.stepperRadius}
                                gapUnits={1}
                                start={
                                    <SetpointStepButton
                                        direction="down"
                                        variant="sign"
                                        disabled={!draft.temperature.down}
                                        size={sizes.stepper}
                                        iconSize={sizes.stepIcon}
                                        radius={sizes.stepperRadius}
                                        onClick={() => draft.temperature.down?.()}
                                    />
                                }
                                end={
                                    <SetpointStepButton
                                        direction="up"
                                        variant="sign"
                                        disabled={!draft.temperature.up}
                                        size={sizes.stepper}
                                        iconSize={sizes.stepIcon}
                                        radius={sizes.stepperRadius}
                                        onClick={() => draft.temperature.up?.()}
                                    />
                                }
                            >
                                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, minWidth: 0 }}>
                                    <Typography
                                        component="span"
                                        sx={{ fontSize: sizes.status, color: label, whiteSpace: 'nowrap' }}
                                    >
                                        {texts.temperature}
                                    </Typography>
                                    <Typography
                                        component="span"
                                        data-heating-holiday-temperature-value=""
                                        sx={{
                                            fontSize: sizes.value,
                                            fontWeight: 500,
                                            fontVariantNumeric: 'tabular-nums',
                                            color: value,
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {draft.temperature.text}
                                    </Typography>
                                </Box>
                            </StepperBar>
                        </Box>
                    </LocalizationProvider>
                ) : null}
                {problem ? (
                    <Typography
                        component="span"
                        data-heating-holiday-problem=""
                        sx={{ fontSize: sizes.status, color: label }}
                    >
                        {problem}
                    </Typography>
                ) : null}
            </OnRaisedSurface>
        </Box>
    );
}
