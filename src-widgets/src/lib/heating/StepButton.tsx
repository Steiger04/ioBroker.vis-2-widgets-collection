/**
 * One ± button of a Heizzone's set-point (stage-1 spec „Bedienen → Sollwert“).
 *
 * @module lib/heating/StepButton
 * @remarks
 * It takes the Bedienakzent (`tones`, ADR-0124 Nachtrag 2026-11-27): a setting, not a state. What
 * a tap writes, and whether it may, is the ± pair's answer (`setpointSteps`); the button only
 * draws it.
 *
 * Two forms (ADR-0124 Nachtrag 2026-11-29 design review): **round** — a key on the accent surface,
 * wherever the set-point is large (ring, tile, detail bar); **sign** — a bare sign in the Bedienakzent
 * at an end of a Stepper-Leiste (`lib/heating/StepperBar`), no surface of its own at rest, under the
 * pointer the bar's hover as an area around the sign. A locked button of either form takes MUI's
 * disabled look: no surface, a grey symbol. A round key on a level of the Erhöhte Fläche (the detail
 * bar) mixes its accent surface over that level, not against the paper (`useAccentColors`).
 */
import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';
import { IconButton, useTheme, type Theme } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '../widgetFamily/motion';
import { useAccentColors } from './../widgetFamily/accentSurface';
import { neutralColors } from '../widgetFamily/neutralColors';
import { accentOnRaised, hoverOnSurface } from './../widgetFamily/accentColors';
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
    /** Round key on the accent surface (default), or a bare sign on a Stepper-Leiste. */
    readonly variant?: 'round' | 'sign';
    /** The corner radius of a sign's hover area in px; a round key stays round. */
    readonly radius?: number;
}

/**
 * The look of a bare sign on the Stepper-Leiste (the second level of the Erhöhte Fläche): no surface
 * at rest, the sign in the Bedienakzent stepped against the bar, under the pointer the bar's hover —
 * thinned, as it lies on the bar's rest.
 *
 * @param theme - The resolved collection theme.
 * @param radius - The hover area's corner radius in px.
 * @returns The sign's style, laid over the round key's.
 */
function signSx(theme: Theme, radius: number | undefined): Record<string, unknown> {
    const { second } = neutralColors(theme).raised;
    return {
        borderRadius: radius === undefined ? undefined : `${radius}px`,
        bgcolor: 'transparent',
        color: accentOnRaised(theme, 'second'),
        '&:hover': { bgcolor: hoverOnSurface(second.surface, second.hover) },
    };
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
 * @param props.variant - Round key or bare sign.
 * @param props.radius - A sign's corner radius in px.
 * @returns The button.
 */
export function StepButton({
    direction,
    disabled,
    size,
    iconSize,
    onClick,
    variant = 'round',
    radius,
}: StepButtonProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const theme = useTheme();
    // A round key on a level of the Erhöhte Fläche (the detail bar) lays its accent over that level.
    const accent = useAccentColors();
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
                // The ripple is the button's only sign of the keyboard focus; without it, a ring in the
                // sign's colour, which reads on the button.
                ...(reducedMotion && {
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'currentColor', outlineOffset: -2 },
                }),
                ...(variant === 'sign' ? signSx(theme, radius) : undefined),
            }}
        >
            {direction === 'up' ? <Add sx={iconSx} /> : <Remove sx={iconSx} />}
        </IconButton>
    );
}
