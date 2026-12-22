/**
 * The frame of everything the family draws: the light of the day, the gradients and what moves.
 *
 * @module widgets/families/house/shared/drawing/Drawing
 * @remarks
 * Fills the element around it. Every part of the drawing stands inside one: it finds the colours of the phase
 * (`dayPhase`), the gradients (`paints`) and the movements here. What moves by itself comes to rest after a while,
 * as a widget hangs on a wall for days and every step of a movement paints the whole drawing again; only smoke keeps
 * pulsing, and what falls from the sky keeps falling, on layers of its own that are painted once (`Fall`). Under
 * `prefers-reduced-motion` nothing moves.
 */
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { phaseVariables, type DayPhase } from './dayPhase';
import { NEUTRAL, OutsideContext, type Outside } from './outside';
import { DrawingPaints } from './paints';

/** The movements, by the class of what moves. */
const MOVING = {
    '& .house-fade': { transition: 'opacity 0.6s ease' },
    '& .house-gate': { transition: 'transform 0.6s ease' },
    '& .house-curtain': { animation: 'house-sway 3.6s ease-in-out 6 alternate' },
    '& .house-air': { strokeDasharray: '26 60', animation: 'house-blow 2.6s linear 8' },
    '& .house-pulse': { animation: 'house-pulse 1.1s ease-in-out infinite alternate' },
    // Back where it began, after an even number of ways.
    '& .house-drift': { animation: 'house-drift 40s ease-in-out 6 alternate' },
    // To both sides of its place and back to it; it turns where the way does.
    '& .house-mower-drive': { animation: 'house-mower-drive 44s ease-in-out 4' },
    '& .house-mower-turn': { animation: 'house-mower-turn 44s step-end 4' },
    // The same turn for a mower that is there in both ways, side by side.
    '& .house-mower-face': { animation: 'house-mower-face 44s step-end 4' },
    '& .house-mower-way': { animation: 'house-mower-way 1.6s linear 12' },
    '& .house-water': { animation: 'house-water 0.7s linear 60' },
    '& .house-falling': { animation: 'house-fall var(--house-seconds) linear infinite' },
    '@keyframes house-sway': { to: { transform: 'skewX(16deg) scaleX(1.18)' } },
    '@keyframes house-blow': { to: { strokeDashoffset: -86 } },
    '@keyframes house-pulse': { to: { opacity: 0.45 } },
    '@keyframes house-drift': { to: { transform: 'translateX(3.5%)' } },
    '@keyframes house-mower-drive': {
        '25%': { transform: 'translateX(var(--house-reach))' },
        '75%': { transform: 'translateX(calc(-1 * var(--house-reach)))' },
    },
    '@keyframes house-mower-turn': { '25%': { transform: 'scaleX(-1)' }, '75%': { transform: 'none' } },
    '@keyframes house-mower-face': { '25%': { transform: 'translateX(-50%)' }, '75%': { transform: 'none' } },
    '@keyframes house-mower-way': { to: { strokeDashoffset: -32 } },
    '@keyframes house-water': { to: { strokeDashoffset: -12 } },
    // By one tile, so no seam and no jump is seen.
    '@keyframes house-fall': { to: { transform: 'translateY(var(--house-tile))' } },
} as const;

/** Props of {@link Drawing}. */
export interface DrawingProps {
    readonly phase: DayPhase;
    /** What it is like outside; unknown without it: green, clear and without snow. */
    readonly outside?: Outside;
    readonly children: ReactNode;
}

/**
 * The frame of a drawing.
 *
 * @param props - Component props, see {@link DrawingProps}.
 * @param props.phase - The phase of the day.
 * @param props.outside - What it is like outside.
 * @param props.children - The drawing.
 * @returns The drawing in the light of the phase.
 */
export default function Drawing({ phase, outside = NEUTRAL, children }: DrawingProps): ReactElement {
    const still = useReducedMotion();
    return (
        <Box
            data-house-drawing={still ? 'still' : 'moving'}
            data-house-season={outside.season}
            sx={{ position: 'absolute', inset: 0, overflow: 'hidden', ...(still ? {} : MOVING) }}
            style={phaseVariables(phase, outside)}
        >
            <OutsideContext.Provider value={outside}>
                <DrawingPaints>{children}</DrawingPaints>
            </OutsideContext.Provider>
        </Box>
    );
}
