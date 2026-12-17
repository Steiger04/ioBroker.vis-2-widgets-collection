/**
 * The moon of the widget „Gute Nacht“: the fuller the less is open, and a tap on it ends the day.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/Moon
 * @remarks
 * Not a phase of the moon: it is read aloud with that. Only the full one has its craters, so it is told from an
 * almost full one at a glance. Stands in an `svg` inside a `Drawing`.
 */
import type { ReactElement } from 'react';

import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { path } from '@/widgets/families/house/shared/drawing/pathText';
import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';

/** The radius of the moon and of the light around it, before it is scaled. */
const RADIUS = 62;
const HALO = 112;

/** How far around the moon a tap counts. */
const REACH = 74;

/** The craters: left, top, radius. */
const CRATERS = [
    [-20, -18, 13],
    [22, 10, 9],
    [-8, 28, 7],
    [26, -26, 6],
] as const;

/** The lit part of a share: its right half and what the shadow leaves of the left one. */
function litPart(share: number): string {
    const bulge = RADIUS * Math.abs(1 - 2 * share);
    return path`M0 ${-RADIUS}A${RADIUS} ${RADIUS} 0 0 1 0 ${RADIUS}A${bulge} ${RADIUS} 0 0 ${share > 0.5 ? 1 : 0} 0 ${-RADIUS}`;
}

/** Props of {@link Moon}. */
export interface MoonProps {
    /** How much of it is lit, from 0 to 1. */
    readonly share: number;
    /** What is read aloud. */
    readonly says: string;
    /** What a tap does; none where there is nothing to do. */
    readonly tap: Tap | undefined;
    /** Where its middle stands, and its radius, in units of the drawing around it. */
    readonly at: { readonly x: number; readonly y: number; readonly radius: number };
}

/**
 * The moon.
 *
 * @param props - Component props, see {@link MoonProps}.
 * @param props.share - How much of it is lit.
 * @param props.says - What is read aloud.
 * @param props.tap - What a tap does.
 * @param props.at - Where it stands, and how large.
 * @returns The moon.
 */
export default function Moon({ share, says, tap, at }: MoonProps): ReactElement {
    const paint = usePaint();
    return (
        <g transform={`translate(${at.x} ${at.y}) scale(${at.radius / RADIUS})`}>
            <circle
                r={HALO}
                fill={paint('halo')}
                opacity={0.4 + 0.6 * share}
            />
            <TapTarget
                says={says}
                tap={tap}
                area={{ x: -REACH, y: -REACH, width: 2 * REACH, height: 2 * REACH }}
                marks={{ 'data-house-moon': String(share) }}
            >
                <circle
                    r={RADIUS}
                    fill="#29507f"
                />
                {share > 0 ? (
                    <path
                        d={litPart(share)}
                        fill="#f6f9ff"
                    />
                ) : null}
                {share === 1
                    ? CRATERS.map(([left, top, size]) => (
                          <circle
                              key={left}
                              cx={left}
                              cy={top}
                              r={size}
                              fill="#c9daf0"
                          />
                      ))
                    : null}
            </TapTarget>
        </g>
    );
}
