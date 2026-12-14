/**
 * A row of pills: equal columns of toggle-like buttons that each start one action (ADR-0124 Nachtrag
 * 2026-12-07: shared by every family that offers a choice of values).
 *
 * @module widgets/families/shared/PillRow
 * @remarks
 * A pill names its action, optionally a detail (the value it writes), and lights while the reported
 * state equals what it would set (`aria-pressed`). The lit pill takes the Bedienakzent's surface and
 * text (`widgets/families/shared/accentColors`, ADR-0124 Nachtrag 2026-11-27: a choice, not a state), the others stay
 * quiet in the Neutralstufe — its line, its label and a faint surface (Nachtrag 2). On a level of the
 * Erhöhte Fläche the accent is mixed over that level and the label stepped against it
 * (`widgets/families/shared/neutralSurface`); on the widget's card both stay as they were. The caller
 * decides which pills exist — only those with a writable target — and what a tap writes; a pill without an action only
 * shows a state (disabled, still lit) — and the row's sizes (`widgets/families/shared/pillSizes`, from the
 * type's plan). An empty row draws nothing. Its test markers carry no family name.
 *
 * On request (each optional; without them the row stays as it was): a pill's own accessible name beside its label,
 * one tab stop for the whole row moved by the arrows, and a set number of columns with a least width, where more
 * pills wrap.
 * Under `prefers-reduced-motion` there is no ripple and no transition.
 */
import { Box, ButtonBase } from '@mui/material';
import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement } from 'react';

import { useAccentColors } from './accentSurface';
import { blackOrWhite } from './colorStepping';
import { useReducedMotion } from './motion';
import { useNeutralColors } from './neutralSurface';
import type { PillSizes } from './pillSizes';

/** One pill of the row. */
export interface Pill {
    /** Stable key; also the test hook `data-widget-family-pill`. */
    readonly key: string;
    /** The translated name of the action. */
    readonly label: string;
    /** Its accessible name where the label alone says too little (e.g. a short name); none: the label names it. */
    readonly name?: string;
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
    /**
     * The pills as lights: the lit one filled with the Bedienakzent's line, its label black or white on it, the others
     * their label alone. `quiet` fills it in the Neutralstufe instead. Without it the lit pill is a tint and the others
     * carry a line.
     */
    readonly solid?: 'accent' | 'quiet';
    /**
     * One tab stop for the row instead of one per pill: it starts on the first lit pill (else the first), follows the
     * focus, the left and right arrows wander round the pills with an action, Home and End go to their ends.
     */
    readonly roving?: boolean;
    /** The columns of its grid; more pills wrap into the next line. None: one column per pill. */
    readonly columns?: number;
    /** The least width of a column in px; none: a column may shrink to nothing. */
    readonly columnMin?: number;
    /** The width of every pill in px, in the middle of its column; none: a pill fills its column. */
    readonly pillWidth?: number;
}

/** The keys that move the one tab stop: from a place among the stops to the next, of so many. */
const MOVES: Readonly<Record<string, (place: number, count: number) => number>> = {
    ArrowRight: (place, count) => (place + 1) % count,
    ArrowLeft: (place, count) => (place + count - 1) % count,
    Home: () => 0,
    End: (_place, count) => count - 1,
};

/**
 * The row of pills.
 *
 * @param props - Component props.
 * @param props.pills - The pills, in display order.
 * @param props.label - The accessible name of the row as a group.
 * @param props.sizes - Its sizes.
 * @param props.locked - Locked for a while, keeping the focus.
 * @param props.solid - The pills as lights.
 * @param props.roving - One tab stop for the row, moved by the arrows.
 * @param props.columns - The columns of its grid.
 * @param props.columnMin - The least width of a column.
 * @param props.pillWidth - The width of every pill.
 * @returns The row; `null` without a pill.
 */
export default function PillRow({
    pills,
    label,
    sizes,
    locked = false,
    solid,
    roving = false,
    columns,
    columnMin,
    pillWidth,
}: PillRowProps): ReactElement | null {
    const reducedMotion = useReducedMotion();
    const [focused, setFocused] = useState<number | undefined>(undefined);
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);
    // Where it lies: on the widget's card, or on a level of the Erhöhte Fläche (the accent mixed over
    // that level, the label stepped against it).
    const lit = useAccentColors();
    const quiet = useNeutralColors();
    if (!pills.length) {
        return null;
    }

    // The least width of a column (on request); the plain row lets a column shrink to nothing.
    const least = columnMin === undefined ? '0' : `${columnMin}px`;

    // The one tab stop (on request): only a pill with an action can take the focus.
    const stops = pills.flatMap((pill, index) => (pill.onClick ? [index] : []));
    const firstLit = stops.find(index => pills[index].active);
    const tabStop = focused !== undefined && stops.includes(focused) ? focused : (firstLit ?? stops[0]);
    const indexOf = (target: EventTarget): number => buttons.current.indexOf(target as HTMLButtonElement);
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        const move = MOVES[event.key];
        const place = stops.indexOf(indexOf(event.target));
        if (!move || place < 0) {
            return;
        }
        event.preventDefault();
        const next = stops[move(place, stops.length)];
        setFocused(next);
        buttons.current[next]?.focus();
    };
    const onFocus = (event: FocusEvent<HTMLDivElement>): void => {
        const index = indexOf(event.target);
        if (index >= 0) {
            setFocused(index);
        }
    };

    return (
        <Box
            data-widget-family-pills=""
            {...(label ? { role: 'group', 'aria-label': label } : {})}
            {...(roving ? { onKeyDown, onFocus } : {})}
            sx={{
                display: 'grid',
                // Round pills keep their width and share the rest between them, the outer ones at the edges.
                gridTemplateColumns: `repeat(${columns ?? pills.length}, minmax(${least}, ${pillWidth === undefined ? '1fr' : `${pillWidth}px`}))`,
                justifyContent: pillWidth === undefined ? undefined : 'space-between',
                gap: sizes.rowGapUnits,
            }}
        >
            {pills.map((pill, index) => {
                // The lit pill keeps its tint under the pointer; a locked one rests as it is.
                const line = pill.active || solid ? 'transparent' : quiet.line;
                const fill = solid === 'quiet' ? quiet.line : lit.line;
                const litSurface = solid ? fill : lit.surface;
                const litText = solid ? blackOrWhite(fill) : lit.text;
                const resting = solid ? 'transparent' : quiet.surface;
                const restingHover = locked ? resting : quiet.hover;
                return (
                    <ButtonBase
                        key={pill.key}
                        data-widget-family-pill={pill.key}
                        {...(roving
                            ? {
                                  ref: (button: HTMLButtonElement | null) => {
                                      buttons.current[index] = button;
                                  },
                                  tabIndex: index === tabStop ? 0 : -1,
                              }
                            : {})}
                        {...(pill.name ? { 'aria-label': pill.name } : {})}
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
                            bgcolor: pill.active ? litSurface : resting,
                            color: pill.active ? litText : quiet.label,
                            fontSize: sizes.font,
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            transition: reducedMotion ? 'none' : 'background-color 150ms, color 150ms',
                            '&:hover': { bgcolor: pill.active ? litSurface : restingHover },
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
