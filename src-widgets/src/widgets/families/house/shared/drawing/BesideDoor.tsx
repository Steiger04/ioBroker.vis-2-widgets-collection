/**
 * What stands beside the front door by the season: tulips or red flowers in a pot, pumpkins, a small fir.
 *
 * @module widgets/families/house/shared/drawing/BesideDoor
 */
import type { ReactElement } from 'react';

import Fir from './Fir';
import { useDrawnOutside } from './outside';
import { Pot, Pumpkin, RedFlowers, Tulips, type Standing } from './plants';

/** The tulips in their pot. */
const IN_POT = [
    { x: -7, y: -21, h: 24, color: '#f2c230' },
    { x: 8, y: -21, h: 25, color: '#e2557a' },
    { x: 0, y: -21, h: 31, color: '#e8483f' },
] as const;

/** Props of {@link BesideDoor}. */
export interface BesideDoorProps extends Standing {
    /** How large it is; 1 is a pot 23 units high. */
    readonly size: number;
}

/**
 * What stands beside the door.
 *
 * @param props - Component props, see {@link BesideDoorProps}.
 * @param props.x - The middle of its foot.
 * @param props.y - The middle of its foot.
 * @param props.size - How large it is.
 * @returns Its things; nothing without a season.
 */
export default function BesideDoor({ x, y, size }: BesideDoorProps): ReactElement | null {
    const { season } = useDrawnOutside();
    return season ? (
        <g transform={`translate(${x} ${y}) scale(${size})`}>
            {season === 'spring' ? (
                <Tulips
                    all={IN_POT}
                    stroke={2.6}
                />
            ) : null}
            {season === 'summer' ? <RedFlowers /> : null}
            {season === 'winter' ? (
                <Fir
                    x={0}
                    y={-18}
                    h={44}
                />
            ) : null}
            {season === 'autumn' ? (
                <>
                    <Pumpkin
                        x={6}
                        y={0}
                        size={1.15}
                    />
                    <Pumpkin
                        x={-17}
                        y={2}
                        size={0.72}
                    />
                </>
            ) : (
                <Pot color={season === 'winter' ? '#7f4d3a' : undefined} />
            )}
        </g>
    ) : null;
}
