/**
 * The Tageskurve of the Tagesblick: how high the sun stands over the day and where it is now, among its tracks of the
 * year.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/SunCurve
 * @remarks
 * A drawing after a solargraph, a pinhole picture exposed for half a year: every day leaves a track, today's shines. The
 * line has the colour of the light of its hour, the sun lights the tracks around it, and low it glows along the horizon.
 * Without words, so nothing is read out: the times of the sun say it all. It is drawn anew once a minute and stands
 * still between, without filters or blending, for a wall tablet to carry it.
 */
import { Box, useTheme } from '@mui/material';
import { useId, useMemo, type ReactElement } from 'react';

import { courseColors, sunLight } from '@/widgets/families/datetime/shared/courseColors';
import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { glowOf, sunCourse, type CoursePoint, type SunCourse } from '@/widgets/families/datetime/shared/sunCurve';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { CURVE } from './sunViews';

import type { SunDrawingProps } from './dayViewPart';

/** The course is drawn in a square of this size and stretched over its room. */
const SQUARE = 1000;

/** How near an end of the line the sun begins to move aside, as a part of the line. */
const NEAR_END = 0.1;

/** Below this height of the drawing in px every other Jahresspur stands, for them not to run into one. */
const DENSE = 56;

/** From how high on, in degrees, the sun no longer glows along the horizon. */
const LOW = 14;

/** Every how many points of the course the line takes a colour. */
const COLOR_STEP = 4;

/** How strong the Jahresspuren are where the sun does not light them. */
const FAINT = { dark: 0.2, light: 0.28 } as const;

const pathOf = (points: readonly CoursePoint[]): string =>
    `M${points.map(({ x, y }) => `${(x * SQUARE).toFixed(1)} ${(y * SQUARE).toFixed(1)}`).join('L')}`;

/** Props of {@link Course} and {@link Sun}. */
interface DrawingProps {
    readonly course: SunCourse;
    /** Where the sun stands now. */
    readonly sun: CoursePoint;
    readonly scale: number;
    /** The height in px from the highest to the lowest point of the drawing. */
    readonly drawn: number;
}

/**
 * The course of the sun in the light of its hours, over the Jahresspuren and the horizon.
 *
 * @param props - Component props.
 * @param props.course - The course.
 * @param props.sun - Where the sun stands.
 * @param props.scale - The Maßstab.
 * @param props.drawn - The height of the drawing.
 * @returns The drawing.
 */
function Course({ course, sun, scale, drawn }: DrawingProps): ReactElement {
    const { points, daylight, tracks, horizon } = course;
    const { lineAt, ahead, isDark } = courseColors(useTheme());
    const { line, label } = useNeutralColors();
    const id = useId();
    const ground = horizon * SQUARE;
    const now = sun.x * SQUARE;
    const isUp = sun.height >= 0;
    const ref = (name: string): string => `url(#${id}${name})`;

    const whole = useMemo(() => pathOf(points), [points]);
    const days = useMemo(() => daylight.map(pathOf), [daylight]);
    const light = useMemo(
        () => daylight.map((day, index) => `${days[index]}V${ground}H${day[0].x * SQUARE}Z`).join(''),
        [daylight, days, ground],
    );
    const isDense = drawn < DENSE;
    const year = useMemo(
        () =>
            tracks
                .filter((_track, index) => !isDense || index % 2 === 0)
                .flat()
                .map(pathOf)
                .join(''),
        [tracks, isDense],
    );
    const hours = useMemo(
        () =>
            points
                .filter(({ height }, index) => index % COLOR_STEP === 0 || height === 0)
                .map(({ x, height }) => (
                    <stop
                        key={x}
                        offset={x}
                        stopColor={lineAt(height)}
                    />
                )),
        [points, lineAt],
    );

    const drawnLine = { fill: 'none', vectorEffect: 'non-scaling-stroke' } as const;
    const trackWidth = Math.max(0.6, CURVE.track * scale);
    /** Light around the sun that fades with the distance from it. */
    const around = (name: string, reach: number, near: number, middle: number): ReactElement => (
        <radialGradient
            id={`${id}${name}`}
            gradientUnits="userSpaceOnUse"
            cx={now}
            cy={sun.y * SQUARE}
            r={reach}
        >
            <stop stopColor={sunLight(sun.height, near)} />
            <stop
                offset="0.4"
                stopColor={sunLight(sun.height, middle)}
            />
            <stop
                offset="1"
                stopColor={sunLight(sun.height, 0)}
            />
        </radialGradient>
    );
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
            <defs>
                <linearGradient
                    id={`${id}hours`}
                    gradientUnits="userSpaceOnUse"
                    x2={SQUARE}
                >
                    {hours}
                </linearGradient>
                <linearGradient
                    id={`${id}horizon`}
                    gradientUnits="userSpaceOnUse"
                    x2={SQUARE}
                >
                    {[0, 1, 1, 0].map((opacity, index) => (
                        <stop
                            key={index}
                            offset={[0, 0.1, 0.9, 1][index]}
                            stopColor={line}
                            stopOpacity={opacity}
                        />
                    ))}
                </linearGradient>
                {isUp && around('tracks', 480, isDark ? 0.8 : 0.9, isDark ? 0.34 : 0.45)}
                {isUp && around('light', 420, isDark ? 0.5 : 0.42, isDark ? 0.18 : 0.16)}
                <clipPath id={`${id}past`}>
                    <rect
                        x={-SQUARE}
                        y={-SQUARE}
                        width={SQUARE + now}
                        height={3 * SQUARE}
                    />
                </clipPath>
            </defs>
            <path
                {...drawnLine}
                data-datetime-tracks=""
                d={year}
                stroke={label}
                strokeOpacity={isDark ? FAINT.dark : FAINT.light}
                strokeWidth={trackWidth}
            />
            {isUp && (
                <>
                    <path
                        {...drawnLine}
                        d={year}
                        stroke={ref('tracks')}
                        strokeWidth={trackWidth}
                    />
                    <path
                        d={light}
                        fill={ref('light')}
                    />
                </>
            )}
            <path
                {...drawnLine}
                d={`M0 ${ground}H${SQUARE}`}
                stroke={ref('horizon')}
                strokeWidth={Math.max(1, 0.75 * scale)}
            />
            <path
                {...drawnLine}
                d={whole}
                stroke={ref('hours')}
                strokeOpacity={ahead}
                strokeWidth={CURVE.thin * scale}
            />
            <path
                {...drawnLine}
                d={days.join('')}
                stroke={ref('hours')}
                strokeLinecap="round"
                strokeWidth={CURVE.line * scale}
                clipPath={ref('past')}
            />
        </svg>
    );
}

/**
 * The sun where it stands now. It shines above the horizon only: low, it is cut in two and glows along the horizon, and
 * its glow outlasts it into the dusk. At night a small one runs below.
 *
 * @param props - Component props.
 * @param props.course - The course.
 * @param props.sun - Where the sun stands.
 * @param props.scale - The Maßstab.
 * @param props.drawn - The height of the drawing.
 * @returns The sun in its light.
 */
function Sun({ course, sun, scale, drawn }: DrawingProps): ReactElement {
    const { lineAt, isDark } = courseColors(useTheme());
    const { height } = sun;
    const isUp = height >= 0;
    const halo = CURVE.halo * scale;
    const disc = (isUp ? CURVE.sun : CURVE.nightSun) * scale;
    const glow = glowOf(height);
    const horizon = CURVE.above * scale + course.horizon * drawn;
    /** From the centre of the sun down to the horizon. */
    const down = (course.horizon - sun.y) * drawn;
    /** The light at a height: the glow takes on the colour of a lower sun towards its edge. */
    const light = (opacity: number, lower = 0): string =>
        sunLight(Math.max(0, height - lower), opacity * (isDark ? 1 : 0.8));
    const centred = { position: 'absolute', transform: 'translate(-50%, -50%)', borderRadius: '50%' } as const;
    /** Around midnight it moves aside, off the end of the line, to stay whole: beyond it the card may end. */
    const aside = (disc / 2) * (Math.max(0, 1 - sun.x / NEAR_END) - Math.max(0, 1 - (1 - sun.x) / NEAR_END));
    const across = { left: `${sun.x * 100}%`, marginLeft: aside };
    const top = CURVE.above * scale + sun.y * drawn;
    const low = glow * Math.max(0, 1 - Math.abs(height) / LOW);

    return (
        <>
            {glow > 0 && (
                // Cut off at the horizon; near an end of the day the glow is as small as the room it has.
                <div style={{ position: 'absolute', inset: 0, top: -halo, height: halo + horizon, overflow: 'hidden' }}>
                    <div
                        style={{
                            ...centred,
                            ...across,
                            top: halo + top,
                            width: `min(${halo}px, ${200 * Math.min(sun.x, 1 - sun.x)}% + ${disc}px)`,
                            aspectRatio: '1',
                            opacity: glow,
                            background: `radial-gradient(closest-side, ${light(0.9)} 16%, ${light(0.45)} 28%, ${light(0.17, 8)} 50%, ${light(0.05, 90)} 76%, ${light(0, 90)})`,
                        }}
                    />
                </div>
            )}
            {low > 0 && (
                <div
                    style={{
                        position: 'absolute',
                        inset: 0,
                        top: horizon - (CURVE.flare.height / 2) * scale,
                        height: CURVE.flare.height * scale,
                        overflow: 'hidden',
                        opacity: low,
                    }}
                >
                    <div
                        style={{
                            ...centred,
                            ...across,
                            top: '50%',
                            width: CURVE.flare.width * scale,
                            height: '100%',
                            background: `radial-gradient(closest-side, ${light(0.95)}, ${light(0.35, 90)} 45%, ${light(0, 90)})`,
                        }}
                    />
                </div>
            )}
            {!isUp && (
                <div
                    style={{
                        ...centred,
                        ...across,
                        top,
                        width: 3 * disc,
                        height: 3 * disc,
                        background: `radial-gradient(closest-side, ${sunLight(height, 0.6)} 30%, ${sunLight(height, 0)})`,
                    }}
                />
            )}
            <div
                data-datetime-sun-now=""
                style={{
                    ...centred,
                    ...across,
                    top,
                    boxSizing: 'border-box',
                    width: disc,
                    height: disc,
                    border: `${CURVE.rim * scale}px solid ${lineAt(height)}`,
                    // A hot core that takes on the colour of its light towards the rim.
                    background: `radial-gradient(closest-side, ${isDark ? '#fffdf2' : '#ffeca6'} ${isUp ? 25 : 60}%, ${sunLight(height + (isUp ? LOW : 0), 1)}) ${lineAt(height)}`,
                    clipPath: isUp ? `inset(0 0 ${Math.max(0, disc / 2 - down)}px)` : undefined,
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
    const daySun = useDaySun();
    // The course stays for the day the widget shows, the sun goes along it.
    const day = daySun?.day;
    const course = useMemo(() => day && sunCourse(day), [day]);
    const drawing = daySun &&
        course && {
            course,
            sun: course.sunAt(daySun.now.at),
            scale,
            drawn: height - (CURVE.above + CURVE.below) * scale,
        };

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
