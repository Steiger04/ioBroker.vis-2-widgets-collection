/**
 * The moon of the widget „Gute Nacht“ over a gerechnetes Bild (ADR-0148): the same moon as the drawn one, with the light
 * of the rendered night on it.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/PaintedMoon
 * @remarks
 * It is no picture of the Studio: it fills while the lamps go out, and that asks for none. So what a picture has from its
 * light is painted: a ball that is brightest where it bulges towards the eye, a soft edge where its day ends, and the
 * faint light of the earth on the rest. As with the drawn one only the full moon has its seas and craters.
 */
import { useId, type ReactElement } from 'react';

import { litPart, MOON_RADIUS as RADIUS, moonStands, type MoonProps } from './Moon';

/** How far its light reaches. */
const SHINE = 172;

/** The seas of the full moon: left, top, half width, half height, how far each is turned. */
const SEAS = [
    [-22, -20, 20, 15, -24],
    [4, -30, 13, 9, 12],
    [-30, 8, 15, 20, 8],
    [20, -8, 13, 11, 20],
    [34, 12, 9, 12, -12],
    [-4, 26, 17, 10, -8],
] as const;

/** Its craters, bright with a shaded floor: left, top, radius. */
const CRATERS = [
    [-14, 44, 6.5],
    [27, 33, 5],
    [40, -20, 4],
    [-44, -14, 4.2],
    [10, 8, 3.4],
    [-2, -50, 3.6],
] as const;

/**
 * The moon, only to be seen.
 *
 * @param props - Component props, see {@link MoonProps}.
 * @param props.share - How much of it is lit.
 * @param props.at - Where it stands, and how large.
 * @returns The moon.
 */
export default function PaintedMoon({ share, at }: MoonProps): ReactElement {
    // The colons of `useId` would have to be escaped in a reference.
    const id = `moon-${useId().replace(/\W/g, '')}-`;
    const by = (name: string): string => `url(#${id}${name})`;
    const isFull = share === 1;
    return (
        <g
            aria-hidden
            data-house-moon-seen="rendered"
            pointerEvents="none"
            transform={moonStands(at)}
        >
            <defs>
                <radialGradient id={`${id}shine`}>
                    <stop
                        offset={0.3}
                        stopColor="#d6e6ff"
                        stopOpacity={0.5}
                    />
                    <stop
                        offset={0.45}
                        stopColor="#a9c9fb"
                        stopOpacity={0.2}
                    />
                    <stop
                        offset={0.7}
                        stopColor="#8fb6f2"
                        stopOpacity={0.06}
                    />
                    <stop
                        offset={1}
                        stopColor="#8fb6f2"
                        stopOpacity={0}
                    />
                </radialGradient>
                <radialGradient
                    id={`${id}dark`}
                    cx={0.6}
                    cy={0.42}
                    r={0.7}
                >
                    <stop
                        offset={0}
                        stopColor="#355c91"
                    />
                    <stop
                        offset={1}
                        stopColor="#1d3d6b"
                    />
                </radialGradient>
                <radialGradient
                    id={`${id}day`}
                    gradientUnits="userSpaceOnUse"
                    cx={6}
                    cy={-10}
                    r={78}
                >
                    <stop
                        offset={0}
                        stopColor="#ffffff"
                    />
                    <stop
                        offset={0.6}
                        stopColor="#f5f8ff"
                    />
                    <stop
                        offset={1}
                        stopColor="#c6d7f1"
                    />
                </radialGradient>
                <filter
                    id={`${id}soft`}
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                >
                    <feGaussianBlur stdDeviation={isFull ? 4.2 : 2.2} />
                </filter>
                <clipPath id={`${id}disc`}>
                    <circle r={RADIUS} />
                </clipPath>
            </defs>
            <circle
                r={SHINE}
                fill={by('shine')}
                opacity={0.3 + 0.7 * share}
            />
            <circle
                r={RADIUS}
                fill={by('dark')}
            />
            <g clipPath={by('disc')}>
                {isFull ? (
                    <circle
                        r={RADIUS}
                        fill={by('day')}
                    />
                ) : share > 0 ? (
                    // Its outer edge is that of the disc, so only the one where the day ends is soft.
                    <path
                        d={litPart(share)}
                        fill={by('day')}
                        stroke={by('day')}
                        strokeWidth={1.5}
                        filter={by('soft')}
                    />
                ) : null}
                {isFull ? (
                    <>
                        <g
                            fill="#7f9cc9"
                            opacity={0.55}
                            filter={by('soft')}
                        >
                            {SEAS.map(([left, top, wide, high, turn]) => (
                                <ellipse
                                    key={left}
                                    cx={left}
                                    cy={top}
                                    rx={wide}
                                    ry={high}
                                    transform={`rotate(${turn} ${left} ${top})`}
                                />
                            ))}
                        </g>
                        {CRATERS.map(([left, top, size]) => (
                            <g key={left}>
                                <circle
                                    cx={left}
                                    cy={top}
                                    r={size}
                                    fill="#ffffff"
                                    opacity={0.75}
                                />
                                <circle
                                    cx={left - size * 0.14}
                                    cy={top - size * 0.14}
                                    r={size * 0.7}
                                    fill="#c3d3ec"
                                />
                            </g>
                        ))}
                    </>
                ) : null}
            </g>
        </g>
    );
}
