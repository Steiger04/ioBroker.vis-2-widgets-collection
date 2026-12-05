/**
 * The Tageskurve of the Tagesblick: how high the sun stands over the day, and where it is now.
 *
 * @module DateTimeDayViewCollectionWidget/SunCurve
 * @remarks
 * Without words, so nothing is read out: the times of the sun say it all.
 */
import { Box, useTheme } from '@mui/material';
import { useId, type ReactElement } from 'react';

import { daySpanOf } from '../lib/datetime/calendarDay';
import { useLocation } from '../lib/datetime/location';
import { useNow, type Now } from '../lib/datetime/now';
import type { GeoPoint } from '../lib/datetime/sun';
import { SUN_YELLOW, sunColors } from '../lib/datetime/sunColors';
import { sunCurve, type CurvePoint, type SunCurve as Curve } from '../lib/datetime/sunCurve';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { CURVE } from './sunViews';

import type { SunDrawingProps } from './dayViewPart';

/** The curve is drawn in a square of this size and stretched over its room. */
const SQUARE = 1000;

/** How near an end of the line the sun begins to move aside, as a part of the line. */
const NEAR_END = 0.1;

/** How strong the light under the curve is: where the sun has shone, and where it will or has long gone down. */
const LIGHT = { lit: 1, ahead: 0.4 } as const;

const pathOf = (points: readonly CurvePoint[]): string =>
    `M${points.map(({ x, y }) => `${(x * SQUARE).toFixed(1)} ${(y * SQUARE).toFixed(1)}`).join('L')}`;

/** The curve of the day the widget shows. */
function curveOf(now: Now, point: GeoPoint): Curve {
    const { from, to } = daySpanOf(now);
    return sunCurve(from, to, now.at, point);
}

/** Props of {@link Course} and {@link Sun}. */
interface DrawingProps {
    readonly curve: Curve;
    readonly scale: number;
    /** The height in px from the highest to the lowest point of the line. */
    readonly drawn: number;
}

/**
 * The course of the sun: a line over its light by day, dots by night.
 *
 * @param props - Component props.
 * @param props.curve - The curve.
 * @param props.scale - The Maßstab.
 * @param props.drawn - The height of the line.
 * @returns The drawing.
 */
function Course({ curve, scale, drawn }: DrawingProps): ReactElement {
    const { stretches, horizon, sun } = curve;
    const colors = sunColors(useTheme());
    const { line } = useNeutralColors();
    const light = useId();
    const ground = horizon * SQUARE;
    const isUp = sun.y < horizon;
    const stroke = { fill: 'none', strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' } as const;

    return (
        <svg
            viewBox={`0 0 ${SQUARE} ${SQUARE}`}
            preserveAspectRatio="none"
            style={{
                position: 'absolute',
                top: CURVE.above * scale,
                width: '100%',
                height: drawn,
                overflow: 'visible',
            }}
        >
            <linearGradient
                id={light}
                gradientUnits="userSpaceOnUse"
                x2="0"
                y2={ground}
            >
                <stop
                    stopColor={SUN_YELLOW}
                    stopOpacity="0.45"
                />
                <stop
                    offset="1"
                    stopColor={SUN_YELLOW}
                    stopOpacity="0"
                />
            </linearGradient>
            <path
                {...stroke}
                d={`M0 ${ground}H${SQUARE}`}
                stroke={line}
                strokeWidth={Math.max(1, 0.75 * scale)}
            />
            {stretches.map(({ light: day, past, points }, index) => {
                const path = pathOf(points);
                const shone = past && isUp;
                return day ? (
                    <g key={index}>
                        <path
                            d={`${path}V${ground}H${points[0].x * SQUARE}Z`}
                            fill={`url(#${light})`}
                            opacity={shone ? LIGHT.lit : LIGHT.ahead}
                        />
                        <path
                            {...stroke}
                            d={path}
                            stroke={shone ? colors.lit : colors.ahead}
                            strokeWidth={(shone ? 1 : 0.7) * CURVE.line * scale}
                        />
                    </g>
                ) : (
                    <path
                        {...stroke}
                        key={index}
                        d={path}
                        stroke={colors.night}
                        strokeWidth={1.5 * scale}
                        strokeDasharray={`0 ${6 * scale}`}
                        // No dot on the end of the day's line.
                        strokeDashoffset={-3 * scale}
                    />
                );
            })}
        </svg>
    );
}

/**
 * The sun where it stands now. It shines above the horizon only: low, it is cut in two, and its glow outlasts it into the dusk.
 *
 * @param props - Component props.
 * @param props.curve - The curve.
 * @param props.scale - The Maßstab.
 * @param props.drawn - The height of the line.
 * @returns The sun with its halo.
 */
function Sun({ curve, scale, drawn }: DrawingProps): ReactElement {
    const { sun, horizon, glow } = curve;
    const { lit, night } = sunColors(useTheme());
    const halo = CURVE.halo * scale;
    const isUp = sun.y < horizon;
    const disc = (isUp ? CURVE.sun : CURVE.nightSun) * scale;
    const rim = CURVE.rim * scale;
    /** From the centre of the sun down to the horizon. */
    const down = (horizon - sun.y) * drawn;
    /** One colour above the horizon, the night's below it, in a disc of a size. */
    const cut = (color: string, size: number): string =>
        `linear-gradient(${isUp ? color : night} ${size / 2 + down}px, ${night} 0)`;
    const centred = { position: 'absolute', transform: 'translate(-50%, -50%)', borderRadius: '50%' } as const;
    /** Around midnight it moves aside, off the end of the line, to stay whole: beyond it the card may end. */
    const aside = (disc / 2) * (Math.max(0, 1 - sun.x / NEAR_END) - Math.max(0, 1 - (1 - sun.x) / NEAR_END));
    const place = { left: `${sun.x * 100}%`, top: CURVE.above * scale + sun.y * drawn, marginLeft: aside };

    return (
        <>
            <div
                style={{
                    ...centred,
                    ...place,
                    width: halo,
                    height: halo,
                    opacity: glow,
                    background: `radial-gradient(closest-side, ${SUN_YELLOW}80 25%, ${SUN_YELLOW}00)`,
                    clipPath: `inset(0 0 ${Math.max(0, halo / 2 - down)}px)`,
                }}
            />
            <div
                data-datetime-sun-now=""
                style={{
                    ...centred,
                    ...place,
                    boxSizing: 'border-box',
                    width: disc,
                    height: disc,
                    border: `${rim}px solid transparent`,
                    background: `${cut(SUN_YELLOW, disc - 2 * rim)} padding-box, ${cut(lit, disc)} border-box`,
                }}
            />
        </>
    );
}

/**
 * The Tageskurve.
 *
 * @param props - See {@link SunDrawingProps}.
 * @param props.scale - The Maßstab.
 * @param props.height - Its height in px.
 * @returns The curve; its room alone without a time or a place.
 */
export default function SunCurve({ scale, height }: SunDrawingProps): ReactElement {
    const now = useNow('minute');
    const { point } = useLocation();
    const drawn = height - (CURVE.above + CURVE.below) * scale;
    const drawing = now && point && { curve: curveOf(now, point), scale, drawn };

    return (
        <Box
            data-datetime-curve=""
            aria-hidden
            style={{ height }}
            sx={{ position: 'relative', flexShrink: 0 }}
        >
            {drawing && (
                <>
                    <Course {...drawing} />
                    <Sun {...drawing} />
                </>
            )}
        </Box>
    );
}
