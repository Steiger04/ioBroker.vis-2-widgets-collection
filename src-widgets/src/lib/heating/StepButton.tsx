/**
 * One round ± button of a Heizzone's set-point (stage-1 spec „Bedienen → Sollwert“).
 *
 * @module lib/heating/StepButton
 * @remarks
 * It takes the Bedienakzent (`tones`, ADR-0124 Nachtrag 2026-11-27): a setting, not a state. What
 * a tap writes, and whether it may, is the ± pair's answer (`setpointSteps`); the button only
 * draws it.
 */
import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';
import { IconButton, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from './motion';
import { accentColors } from './tones';
import { translate } from '../translate';

/** Props of {@link StepButton}. */
export interface StepButtonProps {
    /** − lowers, + raises the set-point. */
    readonly direction: 'down' | 'up';
    /** Disabled: not reported yet, or at the limit. */
    readonly disabled: boolean;
    /** Edge length in px. */
    readonly size: number;
    /** The symbol's size in px, drawn in the theme's rem. */
    readonly iconSize: number;
    readonly onClick: () => void;
}

/**
 * One round ± button.
 *
 * @param props - Component props, see {@link StepButtonProps}.
 * @param props.direction - − or +.
 * @param props.disabled - Whether it is disabled.
 * @param props.size - Edge length in px.
 * @param props.iconSize - The symbol's size in px.
 * @param props.onClick - Steps the set-point.
 * @returns The button.
 */
export function StepButton({ direction, disabled, size, iconSize, onClick }: StepButtonProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const theme = useTheme();
    const accent = accentColors(theme);
    const iconSx = { fontSize: theme.typography.pxToRem(iconSize) };
    return (
        <IconButton
            data-heating-step={direction}
            aria-label={translate(direction === 'up' ? 'heating_soll_erhoehen' : 'heating_soll_senken')}
            disabled={disabled}
            disableRipple={reducedMotion}
            onClick={onClick}
            sx={{
                flex: 'none',
                width: size,
                height: size,
                border: 1,
                borderColor: 'transparent',
                bgcolor: accent.surface,
                color: accent.text,
                transition: reducedMotion ? 'none' : undefined,
                '&:hover': { bgcolor: accent.hover },
            }}
        >
            {direction === 'up' ? <Add sx={iconSx} /> : <Remove sx={iconSx} />}
        </IconButton>
    );
}
