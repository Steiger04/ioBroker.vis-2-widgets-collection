/**
 * A fir of the drawn garden.
 *
 * @module widgets/families/house/shared/drawing/Fir
 */
import type { ReactElement } from 'react';

import { ink } from './dayPhase';
import { path } from './pathText';

/** The three skirts of a fir: where one ends, how far it reaches down from the next, how wide it is. */
const SKIRTS = [
    [0.62, 0, 0.62],
    [0.36, 0.3, 0.82],
    [0.04, 0.56, 1],
] as const;

/** Props of {@link Fir}. */
export interface FirProps {
    /** The middle of its foot. */
    readonly x: number;
    readonly y: number;
    /** Its height. */
    readonly h: number;
}

/**
 * A fir with the light, or the snow, on one side.
 *
 * @param props - Component props, see {@link FirProps}.
 * @param props.x - Where it stands.
 * @param props.y - Where it stands.
 * @param props.h - Its height.
 * @returns The fir.
 */
export default function Fir({ x, y, h }: FirProps): ReactElement {
    const w = h * 0.27;
    return (
        <>
            <path
                d={path`M${x - h * 0.025} ${y + 2}h${h * 0.05}v${-h * 0.1}h${-h * 0.05}z`}
                fill="#3a2a2a"
            />
            {SKIRTS.map(([end, start, width]) => {
                const low = y - h * end;
                const top = y - h * (1 - start * 0.62);
                const half = w * width;
                const right = path`M${x} ${top}Q${x + half * 0.35} ${low - h * 0.1} ${x + half} ${low}`;
                return (
                    <g key={end}>
                        <path
                            d={`${right}${path`Q${x} ${low + h * 0.07} ${x - half} ${low}Q${x - half * 0.35} ${low - h * 0.1} ${x} ${top}z`}`}
                            fill={ink('fir')}
                        />
                        <path
                            d={`${right}${path`Q${x + half * 0.5} ${low - h * 0.05} ${x + half * 0.36} ${low - h * 0.04}Q${x + half * 0.1} ${low - h * 0.14} ${x} ${top}z`}`}
                            fill={ink('firLight')}
                            opacity={0.55}
                        />
                    </g>
                );
            })}
        </>
    );
}
