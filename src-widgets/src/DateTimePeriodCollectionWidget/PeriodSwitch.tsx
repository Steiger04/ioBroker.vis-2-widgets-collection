/**
 * The switch of the Zeitraum: Aktiv on or off, in the Bedienakzent (ADR-0138 Nr. 1, 10); on, its thumb holds 3:1 on the
 * track's tint (`lib/datetime/familyTones`), off it takes the Neutralstufe's label.
 *
 * @module DateTimePeriodCollectionWidget/PeriodSwitch
 * @remarks
 * A `role="switch"` button at least {@link CONTROL_EDGE} px high. A lock for a while — loading, a sequence running,
 * switching on a Zeitraum that is ungültig or nicht gesetzt — takes `aria-disabled` and MUI's disabled look, never
 * HTML `disabled`, so the focus stays (ADR-0143 Nr. 3). Under `prefers-reduced-motion` the thumb does not glide.
 */
import { Box, ButtonBase } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useId, type ReactElement } from 'react';

import { CONTROL_EDGE } from '../lib/datetime/controlEdge';
import { accentLineOnTint } from '../lib/datetime/familyTones';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import { useReducedMotion } from '../lib/widgetFamily/motion';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';

/** The switch's measures in px (Startwerte). */
const SWITCH = { track: 36, trackHeight: 20, thumb: 14, width: 52 } as const;

/** Props of {@link PeriodSwitch}. */
interface PeriodSwitchProps {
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
export default function PeriodSwitch({ on, locked, name, says, onToggle }: PeriodSwitchProps): ReactElement {
    const saysId = useId();
    const accent = useAccentColors();
    const quiet = useNeutralColors();
    // On, the thumb lies on the track's tint: the line holds 3:1 there too.
    const thumbOn = accentLineOnTint(useTheme());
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
                        background: on ? accent.surface : 'transparent',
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
                            background: on ? thumbOn : quiet.label,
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
