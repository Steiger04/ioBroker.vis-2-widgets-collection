/**
 * The switch of Aktiv in the family — the Wecker's and the Zeitraum's (ADR-0136, ADR-0138 Nr. 1, 10): on or off, in the
 * Bedienakzent; on, its track is filled with the Bedienakzent's line and its thumb takes the card's paper, which that
 * line holds 3:1 against; off, the thumb takes the Neutralstufe's label in an empty track. Aktiv empty or unreadable: it stands off and says so beside its state (spec „Aktiv leer oder
 * unlesbar“).
 *
 * @module widgets/families/datetime/shared/ActiveSwitch
 * @remarks
 * A `role="switch"` button at least {@link CONTROL_EDGE} px high. A lock for a while — loading, a sequence running,
 * switching on a Zeitraum that is ungültig or nicht gesetzt — takes `aria-disabled` and MUI's disabled look, never
 * HTML `disabled`, so the focus stays (ADR-0143 Nr. 3). Under `prefers-reduced-motion` the thumb does not glide.
 */
import { Box, ButtonBase, useTheme } from '@mui/material';
import { useId, type ReactElement } from 'react';

import { CONTROL_EDGE } from './controlEdge';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { drawnOver, groundOf } from '@/widgets/families/shared/colorStepping';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';

/** The switch's measures in px (Startwerte). */
const SWITCH = { track: 46, trackHeight: 26, thumb: 20, width: 52 } as const;

/** Props of {@link ActiveSwitch}. */
interface ActiveSwitchProps {
    /** Aktiv reads on. */
    readonly on: boolean;
    /** Locked for a while: no toggle, the focus stays. */
    readonly locked: boolean;
    /** Its accessible name. */
    readonly name: string;
    /** What it says beside its state: Aktiv empty or unreadable (spec „Aktiv leer oder unlesbar“). */
    readonly says?: string;
    /** Toggles it, from a user action. */
    readonly onToggle: () => void;
}

/**
 * The switch.
 *
 * @param props - Component props.
 * @param props.on - Aktiv reads on.
 * @param props.locked - Locked for a while.
 * @param props.name - Its accessible name.
 * @param props.says - What it says beside its state.
 * @param props.onToggle - Toggles it.
 * @returns The switch.
 */
export default function ActiveSwitch({ on, locked, name, says, onToggle }: ActiveSwitchProps): ReactElement {
    const saysId = useId();
    const accent = useAccentColors();
    const quiet = useNeutralColors();
    // The card under the Bedienakzent: the line of it holds 3:1 on every card as it paints.
    const theme = useTheme();
    const { base } = groundOf(theme);
    const paper = theme.palette.mode === 'dark' ? drawnOver(base, '#000000', 0.5) : base;
    const reducedMotion = useReducedMotion();
    const inset = (SWITCH.trackHeight - SWITCH.thumb) / 2 - 1;
    return (
        <>
            <ButtonBase
                role="switch"
                aria-checked={on}
                aria-disabled={locked}
                aria-label={name}
                aria-describedby={says === undefined ? undefined : saysId}
                disableRipple={reducedMotion}
                onClick={() => {
                    if (!locked) {
                        onToggle();
                    }
                }}
                sx={{
                    flexShrink: 0,
                    width: SWITCH.width,
                    height: CONTROL_EDGE,
                    borderRadius: 1,
                    opacity: locked ? 0.38 : 1,
                    cursor: locked ? 'default' : 'pointer',
                }}
            >
                <Box
                    sx={{
                        position: 'relative',
                        width: SWITCH.track,
                        height: SWITCH.trackHeight,
                        borderRadius: SWITCH.trackHeight / 2,
                        border: '1px solid',
                        boxSizing: 'border-box',
                    }}
                    style={{
                        borderColor: on ? accent.line : quiet.line,
                        background: on ? accent.line : 'transparent',
                    }}
                >
                    <Box
                        sx={{
                            position: 'absolute',
                            top: inset,
                            width: SWITCH.thumb,
                            height: SWITCH.thumb,
                            borderRadius: '50%',
                            transition: reducedMotion ? 'none' : 'left 120ms ease',
                        }}
                        style={{
                            left: on ? SWITCH.track - SWITCH.thumb - inset - 2 : inset,
                            background: on ? paper : quiet.label,
                        }}
                    />
                </Box>
            </ButtonBase>
            {says === undefined ? null : (
                <span
                    id={saysId}
                    hidden
                >
                    {says}
                </span>
            )}
        </>
    );
}
