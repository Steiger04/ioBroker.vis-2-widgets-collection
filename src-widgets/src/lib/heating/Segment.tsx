/**
 * A segment: one framed block of choices, each part a symbol before its word (the Raumthermostat's
 * operating-mode segment Auto / Manuell / Boost; ADR-0124 Nachtrag 2026-11-29 design review).
 *
 * @module lib/heating/Segment
 * @remarks
 * The frame draws the Neutralstufe's line (2:1) and its faint surface, as a resting pill does
 * (`lib/heating/PillRow`); the parts inside draw no line and no surface of their own. A part lights
 * while the reported state equals what it would set (`aria-pressed`): the Bedienakzent's surface and
 * text (`lib/heating/tones`, a choice, not a state), the others keep the Neutralstufe's label, and
 * a hovered one shows the Neutralstufe's hover over the frame's surface. The
 * caller decides which parts exist — only those with a writable target — and what a tap writes; a
 * part without an action only shows a state (disabled, still lit) — and the segment's sizes
 * (`lib/heating/partSizes`, from the type's plan, which counts its width). An empty segment draws
 * nothing. Under `prefers-reduced-motion` there is no ripple and no transition.
 */
import { Box, ButtonBase, useTheme } from '@mui/material';
import { decomposeColor, recomposeColor } from '@mui/material/styles';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from './motion';
import type { SegmentSizes } from './partSizes';
import { accentColors, neutralColors } from './tones';

/** One part of the segment. */
export interface SegmentPart {
    /** Stable key; also the test hook `data-heating-pill`, as for a pill of the same action. */
    readonly key: string;
    /** The translated name of the choice. */
    readonly label: string;
    /** The symbol before the word; drawn at the segment's symbol size, hidden from assistive technology. */
    readonly symbol: SegmentSymbol;
    /** The reported state equals what the part sets. */
    readonly active: boolean;
    /** Starts the action; none for a part that only shows a state. */
    readonly onClick?: () => void;
}

/** A part's symbol: its name (the test hook `data-heating-segment-symbol`) and how it draws at a size. */
export interface SegmentSymbol {
    readonly name: string;
    readonly draw: (size: number) => ReactNode;
}

/**
 * The tint a resting part lays over the frame's faint surface while hovered: both together give the
 * Neutralstufe's hover, on which its label keeps 4.5:1 (`lib/heating/tones`) — the hover laid on the
 * surface as it is would stack to a stronger tint (down to 4.0:1 in a dark preset). Both are
 * translucent tints of one colour, so the rest is `1 − (1 − hover) / (1 − surface)`.
 *
 * @param surface - The frame's surface.
 * @param hover - The Neutralstufe's hover.
 * @returns The part's hover tint; the hover itself over an opaque surface.
 */
function hoverOnSurface(surface: string, hover: string): string {
    const under = decomposeColor(surface).values[3] ?? 1;
    const tint = decomposeColor(hover);
    if (under >= 1) {
        return hover;
    }
    const alpha = Math.max(0, 1 - (1 - (tint.values[3] ?? 1)) / (1 - under));
    const [red, green, blue] = tint.values;
    return recomposeColor({ type: 'rgba', values: [red, green, blue, Math.round(alpha * 10000) / 10000] });
}

/** Props of {@link Segment}. */
export interface SegmentProps {
    /** The parts, in display order. */
    readonly parts: readonly SegmentPart[];
    /** The accessible name of the segment as a group. */
    readonly label: string;
    /** Its sizes, from the type's plan. */
    readonly sizes: SegmentSizes;
}

/**
 * The segment.
 *
 * @param props - Component props.
 * @param props.parts - The parts, in display order.
 * @param props.label - The accessible name of the group.
 * @param props.sizes - Its sizes.
 * @returns The segment; `null` without a part.
 */
export default function Segment({ parts, label, sizes }: SegmentProps): ReactElement | null {
    const theme = useTheme();
    const reducedMotion = useReducedMotion();
    if (!parts.length) {
        return null;
    }
    const lit = accentColors(theme);
    const quiet = neutralColors(theme);
    const hover = hoverOnSurface(quiet.surface, quiet.hover);

    return (
        <Box
            data-heating-segment=""
            role="group"
            aria-label={label}
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${parts.length}, minmax(0, 1fr))`,
                gap: `${sizes.gap}px`,
                boxSizing: 'border-box',
                height: sizes.height,
                p: `${sizes.pad}px`,
                borderRadius: `${sizes.radius}px`,
                border: 1,
                borderColor: quiet.line,
                bgcolor: quiet.surface,
            }}
        >
            {parts.map(part => (
                <ButtonBase
                    key={part.key}
                    data-heating-pill={part.key}
                    aria-pressed={part.active}
                    disableRipple={reducedMotion}
                    disabled={!part.onClick}
                    onClick={part.onClick}
                    sx={{
                        minWidth: 0,
                        gap: `${sizes.iconGap}px`,
                        px: sizes.partPadUnits,
                        border: 0,
                        borderRadius: `${sizes.partRadius}px`,
                        bgcolor: part.active ? lit.surface : 'transparent',
                        color: part.active ? lit.text : quiet.label,
                        fontSize: sizes.font,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        transition: reducedMotion ? 'none' : 'background-color 150ms, color 150ms',
                        '&:hover': { bgcolor: part.active ? lit.surface : hover },
                        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                    }}
                >
                    <Box
                        component="span"
                        data-heating-segment-symbol={part.symbol.name}
                        aria-hidden="true"
                        sx={{ display: 'inline-flex', flex: 'none' }}
                    >
                        {part.symbol.draw(sizes.icon)}
                    </Box>
                    <Box
                        component="span"
                        sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >
                        {part.label}
                    </Box>
                </ButtonBase>
            ))}
        </Box>
    );
}
