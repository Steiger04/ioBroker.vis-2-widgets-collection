/**
 * Einfach of Boost und Urlaub: two rows „Boost · …“ and „Urlaub · …“, each with its button (stage-3
 * spec „Boost und Urlaub (Typ)“ → Einfach; ADR-0122 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/BoostHolidayRows
 * @remarks
 * Draws what the content hands it, writes nothing itself: each row is an Erhöhte Fläche (first level)
 * with its text — the label, then its value, ending with an ellipsis where it is too long — and its
 * button in the Bedienakzent (ADR-0124 Nachtrag 2026-11-29), none where the row only shows. Sizes come
 * from the type's plan (`boostHolidayStages`); the rows set none of their own.
 */
import { Box, ButtonBase, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import type { RowSizes } from './boostHolidayStages';

/** A row's button: its label and its action; none to show it locked. */
export interface RowButton {
    /** The test hook `data-heating-row-button`. */
    readonly key: 'start' | 'end' | 'off' | 'plan';
    readonly label: string;
    /** Its action, given the button (the element the focus returns to after a dialog). */
    readonly onClick?: (opener: HTMLElement) => void;
}

/** One row: its label, its value and its button. */
export interface BoostHolidayRow {
    readonly label: string;
    readonly value: string;
    readonly button?: RowButton;
}

/** Props of {@link BoostHolidayRows}. */
export interface BoostHolidayRowsProps {
    readonly boost: BoostHolidayRow;
    readonly holiday: BoostHolidayRow;
    readonly sizes: RowSizes;
}

/**
 * One row.
 *
 * @param props - Component props.
 * @param props.row - Its label, value and button.
 * @param props.name - The test hook `data-heating-row`.
 * @param props.sizes - The rows' sizes.
 * @returns The row.
 */
function Row({ row, name, sizes }: { row: BoostHolidayRow; name: 'boost' | 'holiday'; sizes: RowSizes }): ReactElement {
    const quiet = useNeutralColors();
    const accent = useAccentColors();
    const value = useWerttext('first');
    const reducedMotion = useReducedMotion();
    const { label } = quiet.raised.first;
    const { button } = row;
    return (
        <Box
            data-heating-row={name}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: sizes.gapUnits,
                px: sizes.padXUnits,
                py: sizes.padYUnits,
                borderRadius: `${sizes.radius}px`,
                bgcolor: quiet.raised.first.surface,
                minWidth: 0,
            }}
        >
            <OnRaisedSurface level="first">
                <Typography
                    component="span"
                    noWrap
                    data-heating-row-text=""
                    sx={{ flex: 1, minWidth: 0, fontSize: sizes.text }}
                >
                    <Box
                        component="span"
                        sx={{ fontWeight: 600, color: label }}
                    >
                        {row.label}
                    </Box>
                    <Box
                        component="span"
                        sx={{ color: label }}
                    >
                        {' · '}
                    </Box>
                    <Box
                        component="span"
                        sx={{ fontVariantNumeric: 'tabular-nums', color: value }}
                    >
                        {row.value}
                    </Box>
                </Typography>
                {button ? (
                    <ButtonBase
                        data-heating-row-button={button.key}
                        disabled={!button.onClick}
                        disableRipple={reducedMotion}
                        onClick={event => button.onClick?.(event.currentTarget)}
                        sx={{
                            flex: 'none',
                            height: sizes.button,
                            px: sizes.buttonPadXUnits,
                            borderRadius: `${sizes.buttonRadius}px`,
                            bgcolor: accent.surface,
                            color: accent.text,
                            fontSize: sizes.buttonFont,
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            transition: reducedMotion ? 'none' : 'background-color 150ms',
                            '&:hover': { bgcolor: accent.hover },
                            '&.Mui-disabled': { opacity: 0.6 },
                            '&.Mui-focusVisible': {
                                outline: '2px solid',
                                outlineColor: 'primary.main',
                                outlineOffset: 2,
                            },
                        }}
                    >
                        {button.label}
                    </ButtonBase>
                ) : null}
            </OnRaisedSurface>
        </Box>
    );
}

/**
 * Einfach's two rows.
 *
 * @param props - Component props, see {@link BoostHolidayRowsProps}.
 * @param props.boost - The Boost row.
 * @param props.holiday - The Urlaub row.
 * @param props.sizes - The rows' sizes.
 * @returns The rows.
 */
export default function BoostHolidayRows({ boost, holiday, sizes }: BoostHolidayRowsProps): ReactElement {
    return (
        <Box
            data-heating-region="rows"
            sx={{ display: 'flex', flexDirection: 'column', gap: sizes.rowGapUnits, minHeight: 0 }}
        >
            <Row
                row={boost}
                name="boost"
                sizes={sizes}
            />
            <Row
                row={holiday}
                name="holiday"
                sizes={sizes}
            />
        </Box>
    );
}
