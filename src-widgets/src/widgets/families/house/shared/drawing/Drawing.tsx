/**
 * The frame of everything the family draws: the light of the day, the gradients and what moves.
 *
 * @module widgets/families/house/shared/drawing/Drawing
 * @remarks
 * Fills the element around it. Every part of the drawing stands inside one: it finds the colours of the phase
 * (`dayPhase`), the gradients (`paints`) and the movements here. What moves by itself comes to rest after a while,
 * as a widget hangs on a wall for days and every step of a movement paints the whole drawing again; only smoke keeps
 * pulsing. Under `prefers-reduced-motion` nothing moves.
 */
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { phaseVariables, type DayPhase } from './dayPhase';
import { DrawingPaints } from './paints';

/** The movements, by the class of what moves. */
const MOVING = {
    '& .house-fade': { transition: 'opacity 0.6s ease' },
    '& .house-gate': { transition: 'transform 0.6s ease' },
    '& .house-curtain': { animation: 'house-sway 3.6s ease-in-out 6 alternate' },
    '& .house-air': { strokeDasharray: '26 60', animation: 'house-blow 2.6s linear 8' },
    '& .house-pulse': { animation: 'house-pulse 1.1s ease-in-out infinite alternate' },
    '@keyframes house-sway': { to: { transform: 'skewX(16deg) scaleX(1.18)' } },
    '@keyframes house-blow': { to: { strokeDashoffset: -86 } },
    '@keyframes house-pulse': { to: { opacity: 0.45 } },
} as const;

/** Props of {@link Drawing}. */
export interface DrawingProps {
    readonly phase: DayPhase;
    readonly children: ReactNode;
}

/**
 * The frame of a drawing.
 *
 * @param props - Component props, see {@link DrawingProps}.
 * @param props.phase - The phase of the day.
 * @param props.children - The drawing.
 * @returns The drawing in the light of the phase.
 */
export default function Drawing({ phase, children }: DrawingProps): ReactElement {
    const still = useReducedMotion();
    return (
        <Box
            data-house-drawing={still ? 'still' : 'moving'}
            sx={{ position: 'absolute', inset: 0, overflow: 'hidden', ...(still ? {} : MOVING) }}
            style={phaseVariables(phase)}
        >
            <DrawingPaints>{children}</DrawingPaints>
        </Box>
    );
}
