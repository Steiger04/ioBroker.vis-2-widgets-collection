/**
 * A row of pills: equal columns of toggle-like buttons that each start one action (ADR-0124 Nachtrag
 * 2026-12-07: shared by every family that offers a choice of values).
 *
 * @module lib/widgetFamily/PillRow
 * @remarks
 * A pill names its action, optionally a detail (the value it writes), and lights while the reported
 * state equals what it would set (`aria-pressed`). The lit pill takes the Bedienakzent's surface and
 * text (`lib/widgetFamily/accentColors`, ADR-0124 Nachtrag 2026-11-27: a choice, not a state), the others stay
 * quiet in the Neutralstufe — its line, its label and a faint surface (Nachtrag 2). On a level of the
 * Erhöhte Fläche the accent is mixed over that level and the label stepped against it
 * (`lib/widgetFamily/neutralSurface`); on the widget's card both stay as they were. The caller
 * decides which pills exist — only those with a writable target — and what a tap writes; a pill without an action only
 * shows a state (disabled, still lit) — and the row's sizes (`lib/widgetFamily/pillSizes`, from the
 * type's plan). An empty row draws nothing. Its test markers carry no family name.
 * Under `prefers-reduced-motion` there is no ripple and no transition.
 */
import { Box, ButtonBase } from '@mui/material';
import type { ReactElement } from 'react';

import { useAccentColors } from './accentSurface';
import { useReducedMotion } from './motion';
import { useNeutralColors } from './neutralSurface';
import type { PillSizes } from './pillSizes';

/** One pill of the row. */
export interface Pill {
    /** Stable key; also the test hook `data-widget-family-pill`. */
    readonly key: string;
    /** The translated name of the action. */
    readonly label: string;
    /** A detail beside the name, e.g. the value the pill writes. */
    readonly detail?: string;
    /** The reported state equals what the pill sets. */
    readonly active: boolean;
    /** Starts the action; none for a pill that only shows a state. */
    readonly onClick?: () => void;
}

/** Props of {@link PillRow}. */
export interface PillRowProps {
    /** The pills, in display order. */
    readonly pills: readonly Pill[];
    /** The accessible name of the row as a group; none for an unnamed row. */
    readonly label?: string;
    /** Its sizes, from the type's plan. */
    readonly sizes: PillSizes;
    /**
     * A lock for a while (loading, a sequence running): `aria-disabled` instead of `disabled`, so the
     * focus stays; no tap while it holds, the look as a pill without an action.
     */
    readonly locked?: boolean;
    /** Frames the lit pill in the Bedienakzent's line, beside its tint; without it the lit pill has no line. */
    readonly framedLit?: boolean;
}

/**
 * The row of pills.
 *
 * @param props - Component props.
 * @param props.pills - The pills, in display order.
 * @param props.label - The accessible name of the row as a group.
 * @param props.sizes - Its sizes.
 * @param props.locked - Locked for a while, keeping the focus.
 * @param props.framedLit - Frames the lit pill in the Bedienakzent.
 * @returns The row; `null` without a pill.
 */
export default function PillRow({
    pills,
    label,
    sizes,
    locked = false,
    framedLit = false,
}: PillRowProps): ReactElement | null {
    const reducedMotion = useReducedMotion();
    // Where it lies: on the widget's card, or on a level of the Erhöhte Fläche (the accent mixed over
    // that level, the label stepped against it).
    const lit = useAccentColors();
    const quiet = useNeutralColors();
    if (!pills.length) {
        return null;
    }

    return (
        <Box
            data-widget-family-pills=""
            {...(label ? { role: 'group', 'aria-label': label } : {})}
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${pills.length}, minmax(0, 1fr))`,
                gap: sizes.rowGapUnits,
            }}
        >
            {pills.map(pill => {
                // The lit pill keeps its tint under the pointer; a locked one rests as it is.
                const line = pill.active ? (framedLit ? lit.line : 'transparent') : quiet.line;
                const restingHover = locked ? quiet.surface : quiet.hover;
                return (
                    <ButtonBase
                        key={pill.key}
                        data-widget-family-pill={pill.key}
                        aria-pressed={pill.active}
                        disableRipple={reducedMotion || (locked && Boolean(pill.onClick))}
                        disabled={!pill.onClick}
                        {...(locked && pill.onClick ? { 'aria-disabled': true } : { onClick: pill.onClick })}
                        sx={{
                            minWidth: 0,
                            height: sizes.height,
                            gap: `${sizes.gap}px`,
                            px: sizes.padUnits,
                            borderRadius: `${sizes.radius}px`,
                            border: 1,
                            borderColor: line,
                            bgcolor: pill.active ? lit.surface : quiet.surface,
                            color: pill.active ? lit.text : quiet.label,
                            fontSize: sizes.font,
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            transition: reducedMotion ? 'none' : 'background-color 150ms, color 150ms',
                            '&:hover': { bgcolor: pill.active ? lit.surface : restingHover },
                            ...(locked && { cursor: 'default' }),
                            '&.Mui-focusVisible': {
                                outline: '2px solid',
                                outlineColor: 'primary.main',
                                outlineOffset: 2,
                            },
                        }}
                    >
                        <Box
                            component="span"
                            sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
                        >
                            {pill.label}
                        </Box>
                        {pill.detail ? (
                            <Box
                                component="span"
                                data-widget-family-pill-detail=""
                                sx={{ flex: 'none', fontVariantNumeric: 'tabular-nums' }}
                            >
                                {pill.detail}
                            </Box>
                        ) : null}
                    </ButtonBase>
                );
            })}
        </Box>
    );
}
