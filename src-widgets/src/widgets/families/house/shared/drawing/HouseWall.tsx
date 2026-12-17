/**
 * The wall of the drawn house from near, beside a place outside.
 *
 * @module widgets/families/house/shared/drawing/HouseWall
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';

/** How far the wall reaches out of every picture. */
const FAR = 1200;

/**
 * The wall: its corner is at 0, its foot at the floor of the place beside it.
 *
 * @param props - Component props.
 * @param props.height - How high it reaches; by default out of every picture.
 * @returns The wall.
 */
export default function HouseWall({ height = FAR }: { height?: number }): ReactElement {
    return (
        <>
            <path
                d={`M${-FAR} ${-height}H0V-8H${-FAR}z`}
                fill={ink('wood')}
            />
            <path
                d={Array.from({ length: FAR / 16 }, (_, index) => `M${-12 - index * 16} ${-height}V-8`).join('')}
                stroke="rgba(0, 0, 0, 0.16)"
                strokeWidth={1.6}
            />
            <path
                d={`M${-FAR}-22H0V-6H${-FAR}z`}
                fill={ink('base')}
            />
        </>
    );
}
