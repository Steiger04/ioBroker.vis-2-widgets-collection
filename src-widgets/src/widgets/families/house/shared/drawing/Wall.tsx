/**
 * A wall of boards that fills a drawing, in the light that falls on it from above.
 *
 * @module widgets/families/house/shared/drawing/Wall
 * @remarks
 * Where a drawing shows one window or the front door from near, there is no sky: the wall reaches to every edge of any
 * box.
 */
import { Box } from '@mui/material';
import type { ReactElement, SVGProps } from 'react';

import { ink } from './dayPhase';

/** How far it reaches around the middle of the drawing. */
const REACH = 900;

/** Props of {@link Wall}. */
export interface WallProps {
    /** What it is made of. */
    readonly color: 'wall' | 'wood';
    /** The height of a board. */
    readonly board: number;
    /** How much light lies on its upper end, from 0 to 1. */
    readonly light: number;
    /** How much shadow lies on its lower end, from 0 to 1. */
    readonly shadow: number;
    /** The `svg` of every layer of the drawing. */
    readonly layer: SVGProps<SVGSVGElement>;
}

/**
 * The wall.
 *
 * @param props - Component props, see {@link WallProps}.
 * @param props.color - What it is made of.
 * @param props.board - The height of a board.
 * @param props.light - The light on its upper end.
 * @param props.shadow - The shadow on its lower end.
 * @param props.layer - The `svg` of every layer.
 * @returns The wall.
 */
export default function Wall({ color, board, light, shadow, layer }: WallProps): ReactElement {
    const half = Math.ceil(REACH / board);
    return (
        <>
            <svg
                aria-hidden
                {...layer}
            >
                <rect
                    x={-REACH}
                    y={-REACH}
                    width={2 * REACH}
                    height={2 * REACH}
                    fill={ink(color)}
                />
                <path
                    d={Array.from(
                        { length: 2 * half },
                        (_, index) => `M${-REACH} ${(index - half) * board}H${REACH}`,
                    ).join('')}
                    stroke="rgba(0, 0, 0, 0.15)"
                    strokeWidth={1.6}
                />
            </svg>
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    background: `linear-gradient(to bottom left, rgba(255, 255, 255, ${light}), rgba(0, 0, 0, ${shadow}))`,
                }}
            />
        </>
    );
}
