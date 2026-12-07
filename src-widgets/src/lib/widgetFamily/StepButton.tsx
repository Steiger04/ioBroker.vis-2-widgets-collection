/**
 * One ± key (ADR-0124 Nachtrag 2026-12-07: shared by every family that steps a value).
 *
 * @module lib/widgetFamily/StepButton
 * @remarks
 * It takes the Bedienakzent (`lib/widgetFamily/accentColors`, ADR-0124 Nachtrag 2026-11-27): a
 * setting, not a state. What a tap writes, and whether it may, is the caller's answer; the key only
 * draws it. Its accessible name and its test marker come from the caller, so the key knows no family.
 *
 * Two forms (ADR-0124 Nachtrag 2026-11-29 design review): **round** — a key on the accent surface;
 * **sign** — a bare sign in the Bedienakzent on the second level of the Erhöhte Fläche, no surface of
 * its own at rest, under the pointer that level's hover as an area around the sign. A locked key of
 * either form takes MUI's disabled look: no surface, a grey symbol, no ripple. A round key on a level of the
 * Erhöhte Fläche mixes its accent surface over that level, not against the paper (`useAccentColors`).
 *
 * Without the optional inputs the key is a tab stop, answers a click and locks as MUI's `disabled`
 * (ADR-0122 Nachtrag 2026-12-04 Nr. 2: a type hands its deviation in).
 */
import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';
import { IconButton, useTheme, type Theme } from '@mui/material';
import type { PointerEventHandler, ReactElement } from 'react';

import { accentOnRaised, hoverOnSurface } from './accentColors';
import { useAccentColors } from './accentSurface';
import { useReducedMotion } from './motion';
import { neutralColors } from './neutralColors';

/** Pointer handlers a caller hands in to hold the key (the holding itself is the caller's). */
export interface StepButtonPointer {
    readonly onPointerDown?: PointerEventHandler<HTMLButtonElement>;
    readonly onPointerUp?: PointerEventHandler<HTMLButtonElement>;
    readonly onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
    readonly onPointerLeave?: PointerEventHandler<HTMLButtonElement>;
}

/** Props of {@link StepButton}. */
export interface StepButtonProps {
    /** − lowers, + raises the value. */
    readonly direction: 'down' | 'up';
    /** The key's accessible name. */
    readonly label: string;
    /** A data attribute the key carries with its direction as the value, as a test marker. */
    readonly marker?: `data-${string}`;
    /** Disabled: no value to step yet, or at the limit. */
    readonly disabled: boolean;
    /** Edge length in px. */
    readonly size: number;
    /** The symbol's size in px, drawn in the theme's rem. */
    readonly iconSize: number;
    readonly onClick: () => void;
    /** Round key on the accent surface (default), or a bare sign on the second level. */
    readonly variant?: 'round' | 'sign';
    /** The corner radius of a sign's hover area in px; a round key stays round. */
    readonly radius?: number;
    /** Whether the key is a tab stop (default); `false` leaves it out of the tab order. */
    readonly tabStop?: boolean;
    /** Pointer handlers for holding from outside; none: the key answers a click only. */
    readonly pointer?: StepButtonPointer;
    /**
     * A lock for a while (loading, a sequence running): `aria-disabled` instead of `disabled`, so the
     * focus stays; MUI's disabled look, no click and no press while it holds. Release, cancel and leave
     * still reach the caller, so a hold that began before the lock ends.
     */
    readonly locked?: boolean;
}

/**
 * The look of a bare sign on the second level of the Erhöhte Fläche: no surface at rest, the sign in
 * the Bedienakzent stepped against the level, under the pointer the level's hover — thinned, as it lies
 * on the level's rest.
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
 * One ± key.
 *
 * @param props - Component props, see {@link StepButtonProps}.
 * @param props.direction - − or +.
 * @param props.label - The accessible name.
 * @param props.marker - The test marker.
 * @param props.disabled - Whether it is disabled.
 * @param props.size - Edge length in px.
 * @param props.iconSize - The symbol's size in px.
 * @param props.onClick - Steps the value.
 * @param props.variant - Round key or bare sign.
 * @param props.radius - A sign's corner radius in px.
 * @param props.tabStop - Whether the key is a tab stop.
 * @param props.pointer - Pointer handlers for holding.
 * @param props.locked - Locked for a while, keeping the focus.
 * @returns The key.
 */
export function StepButton({
    direction,
    label,
    marker,
    disabled,
    size,
    iconSize,
    onClick,
    variant = 'round',
    radius,
    tabStop = true,
    pointer,
    locked = false,
}: StepButtonProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const theme = useTheme();
    // A round key on a level of the Erhöhte Fläche lays its accent over that level.
    const accent = useAccentColors();
    const iconSx = { fontSize: theme.typography.pxToRem(iconSize) };
    return (
        <IconButton
            {...(marker ? { [marker]: direction } : {})}
            aria-label={label}
            disabled={disabled}
            disableRipple={reducedMotion || locked}
            tabIndex={tabStop ? undefined : -1}
            {...(locked
                ? {
                      'aria-disabled': true,
                      // A hold that began before the lock still ends: release, cancel and leave write nothing.
                      onPointerUp: pointer?.onPointerUp,
                      onPointerCancel: pointer?.onPointerCancel,
                      onPointerLeave: pointer?.onPointerLeave,
                  }
                : { onClick, ...pointer })}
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
                // The ripple is the key's only sign of the keyboard focus; without it (reduced motion, or
                // locked as MUI locks it), a ring in the sign's colour, which reads on the key.
                ...((reducedMotion || locked) && {
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'currentColor', outlineOffset: -2 },
                }),
                ...(variant === 'sign' ? signSx(theme, radius) : undefined),
                // MUI's disabled look of an IconButton, without `disabled`: the focus stays on the key.
                ...(locked && {
                    cursor: 'default',
                    bgcolor: 'transparent',
                    color: 'action.disabled',
                    '&:hover': { bgcolor: 'transparent' },
                }),
            }}
        >
            {direction === 'up' ? <Add sx={iconSx} /> : <Remove sx={iconSx} />}
        </IconButton>
    );
}
