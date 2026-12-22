/**
 * The moon of the widget „Gute Nacht“: the fuller the less is open, and a tap on it ends the day.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/Moon
 * @remarks
 * Not a phase of the moon: it is read aloud with that. Only the full one has its craters, so it is told from an
 * almost full one at a glance. Stands in an `svg` inside a `Drawing`: its light may lie behind a house while the tap lies
 * over it, so they are two parts.
 */
import type { ReactElement } from 'react';

import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { path } from '@/widgets/families/house/shared/drawing/pathText';
import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';

/** The radius of the moon before it is scaled. */
export const MOON_RADIUS = 62;

/** The radius of the light around it. */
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

/**
 * The lit part of the moon: its right half and what the shadow leaves of the left one.
 *
 * @param share - How much of it is lit.
 * @returns It, as a path around the middle of the moon.
 */
export function litPart(share: number): string {
    const bulge = MOON_RADIUS * Math.abs(1 - 2 * share);
    return path`M0 ${-MOON_RADIUS}A${MOON_RADIUS} ${MOON_RADIUS} 0 0 1 0 ${MOON_RADIUS}A${bulge} ${MOON_RADIUS} 0 0 ${share > 0.5 ? 1 : 0} 0 ${-MOON_RADIUS}`;
}

/** Where the middle of the moon stands, and its radius, in units of the drawing around it. */
export interface MoonPlace {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
}

/**
 * How the moon is moved and scaled to its place.
 *
 * @param place - Its place.
 * @param place.x - Where its middle is.
 * @param place.y - Where its middle is.
 * @param place.radius - Its radius there.
 * @returns The transform.
 */
export const moonStands = ({ x, y, radius }: MoonPlace): string =>
    `translate(${x} ${y}) scale(${radius / MOON_RADIUS})`;

/** Props of {@link Moon}. */
export interface MoonProps {
    /** How much of it is lit, from 0 to 1. */
    readonly share: number;
    readonly at: MoonPlace;
}

/**
 * The moon, only to be seen.
 *
 * @param props - Component props, see {@link MoonProps}.
 * @param props.share - How much of it is lit.
 * @param props.at - Where it stands, and how large.
 * @returns The moon.
 */
export function Moon({ share, at }: MoonProps): ReactElement {
    const paint = usePaint();
    return (
        <g
            aria-hidden
            data-house-moon-seen="drawn"
            pointerEvents="none"
            transform={moonStands(at)}
        >
            <circle
                r={HALO}
                fill={paint('halo')}
                opacity={0.4 + 0.6 * share}
            />
            <circle
                r={MOON_RADIUS}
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
        </g>
    );
}

/** Props of {@link MoonTap}. */
export interface MoonTapProps extends MoonProps {
    /** What is read aloud. */
    readonly says: string;
    /** What a tap does; none where there is nothing to do. */
    readonly tap: Tap | undefined;
}

/**
 * What is heard and tapped at the moon.
 *
 * @param props - Component props, see {@link MoonTapProps}.
 * @param props.share - How much of it is lit.
 * @param props.says - What is read aloud.
 * @param props.tap - What a tap does.
 * @param props.at - Where it stands, and how large.
 * @returns The part.
 */
export function MoonTap({ share, says, tap, at }: MoonTapProps): ReactElement {
    return (
        <g transform={moonStands(at)}>
            <TapTarget
                says={says}
                tap={tap}
                area={{ x: -REACH, y: -REACH, width: 2 * REACH, height: 2 * REACH }}
                marks={{ 'data-house-moon': String(share) }}
            />
        </g>
    );
}
