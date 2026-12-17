/**
 * Snow on something of the drawn house.
 *
 * @module widgets/families/house/shared/drawing/LyingSnow
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';
import { useDrawnOutside } from './outside';
import { tenth } from './pathText';

/**
 * Snow where it lies.
 *
 * @param props - Component props.
 * @param props.d - Its shape.
 * @returns The snow; nothing while none lies.
 */
export default function LyingSnow({ d }: { d: string }): ReactElement | null {
    return useDrawnOutside().snow ? (
        <path
            data-house-snow=""
            d={d}
            fill={ink('snow')}
        />
    ) : null;
}

/** How far the snow hangs over the eaves, from the ridge down. */
const HANGING = [15, 24, 17, 27, 16, 22, 14] as const;

/** Beyond the end of the roof. */
const OVER = 1.03;

/**
 * Snow on the two sides of a gable.
 *
 * @param x - The ridge.
 * @param y - The ridge.
 * @param dx - How far a side reaches.
 * @param dy - How far it falls.
 * @returns Its shape.
 */
export function snowOnGable(x: number, y: number, dx: number, dy: number): string {
    const at = (px: number, py: number): string => `${tenth(px)} ${tenth(py)}`;
    return [1, -1]
        .map(side => {
            const along = (share: number, down: number): string => at(x + side * dx * share, y + dy * share + down);
            const steps = HANGING.map((hang, index) => {
                const end = OVER - ((index + 1) * OVER) / HANGING.length;
                const between = end + (0.5 * OVER) / HANGING.length;
                return `Q${along(between, hang + 12)} ${along(end, index === HANGING.length - 1 ? 16 : 9)}`;
            }).join('');
            return (
                `M${at(x, y - 15)}Q${at(x + side * 12, y - 15)} ${at(x + side * 24, y - 3)}L${along(1.02, -12)}` +
                `Q${at(x + side * dx * 1.07, y + dy * 1.05)} ${along(1.05, 0)}${steps}L${at(x, y + 16)}z`
            );
        })
        .join('');
}
