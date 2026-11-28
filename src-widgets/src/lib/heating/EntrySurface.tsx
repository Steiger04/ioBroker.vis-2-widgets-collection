/**
 * The tap surface of a house type's entry (ADR-0122 Nr. 10, Nachtrag 2026-11-28): a tap on the
 * entry, or its keyboard equivalent, opens the entry dialog.
 *
 * @module lib/heating/EntrySurface
 * @remarks
 * One button over the whole entry, as the Mini tile's (`SizeStages`): the entry stays its visual
 * layout, the button lies over it and takes its corners. The entry's own controls (± of its
 * set-point) are buttons of their own beside it, never inside it — a button in a button is invalid
 * and a screen reader needs both targets apart; they stand above it in {@link Raised}, which also
 * catches a tap on a disabled control, so that tap opens nothing either. The button is a native
 * one: focus, Enter and Space come from the platform. Its accessible name is the entry's name.
 *
 * In the editor the host's edit overlay takes the tap, unless the widget is locked — then it opens
 * as at runtime; there is no edit path of its own (ADR-0122 Nr. 8).
 */
import { Box, ButtonBase, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from './motion';
import { neutralColors } from './tones';

/** Props of {@link EntrySurface}. */
export interface EntrySurfaceProps {
    /** The entry's name: the button's accessible name. */
    name: string;
    /** Whether the entry's dialog is open. */
    open: boolean;
    /** Opens the entry's dialog; the button is where the focus returns on closing. */
    onOpen: (opener: HTMLElement) => void;
}

/**
 * The tap surface: put it into the entry's box last, the box positioned (`position: relative`).
 *
 * @param props - Component props, see {@link EntrySurfaceProps}.
 * @param props.name - The entry's name.
 * @param props.open - Whether the entry's dialog is open.
 * @param props.onOpen - Opens the entry's dialog.
 * @returns The button over the entry.
 */
export default function EntrySurface({ name, open, onOpen }: EntrySurfaceProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const quiet = neutralColors(useTheme());
    return (
        <ButtonBase
            data-heating-entry-open=""
            aria-label={name}
            aria-haspopup="dialog"
            aria-expanded={open}
            disableRipple={reducedMotion}
            onClick={event => onOpen(event.currentTarget)}
            sx={{
                position: 'absolute',
                inset: 0,
                zIndex: 0,
                borderRadius: 'inherit',
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                '&:hover': { bgcolor: quiet.hover },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
            }}
        />
    );
}

/**
 * An entry's own control above its tap surface: tapping it never opens the dialog.
 *
 * @param props - Component props.
 * @param props.children - The control.
 * @returns The control, raised; nothing without one.
 */
export function Raised({ children }: { children: ReactNode }): ReactElement | null {
    return children == null ? null : (
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', flex: 'none' }}>{children}</Box>
    );
}
