/**
 * The sun-position diagram of the Kompass, a solargraph from above: the paths of the year as fine tracks, the path of
 * the day in the light of its hours, the sun at its place, its light falling on the house and the shadow behind it.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/CompassDiagram
 * @remarks
 * The edge is the horizon, the middle straight up, north up. The path of the day takes the colours of the Tageskurve
 * (`widgets/families/datetime/shared/courseColors`), the facades in the sun the sun's yellow (`widgets/families/datetime/shared/sunColors`), each stepped for
 * the card; the tracks of the year, the light and the shadow are ornament and stay faint. Plain shapes and gradients,
 * without filter or blending, drawn once a minute.
 */
import { Box, useTheme } from '@mui/material';
import { useId, useMemo, type ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { courseColors, sunLight } from '@/widgets/families/datetime/shared/courseColors';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { lightMarkOf } from '@/widgets/families/datetime/shared/lightMark';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { compassGround, sunColors } from '@/widgets/families/datetime/shared/sunColors';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { spokenCompass, type CompassFacts, type SkyPlace } from './compassFacts';

/** The diagram in its own units: its middle, the horizon's radius, the house's half side. */
const DIAGRAM = { size: 200, middle: 100, horizon: 76, house: 15 } as const;

/** Where the letters of the main points stand from the middle, in the diagram's units. */
const LETTER_RADIUS = 88;

/** The size of those letters in the diagram's units, and the least they show at: no text below 11 px. */
const LETTER = { font: 14, least: 11 } as const;

/** The letters of the four main points of the compass, from north clockwise, as their keys end. */
const MAIN_POINTS = ['n', 'o', 's', 'w'] as const;

/** The directions between the main points with a tick on the horizon, every 15°. */
const TICKS = Array.from({ length: 24 }, (_, index) => index * 15).filter(azimuth => azimuth % 90 !== 0);

/** From which size on, in px, the diagram has room for its ticks and every track of the year. */
const DETAILED = 120;

/** The heights of the sun at which the path takes a colour of its own, from the middle of the diagram out. */
const HEIGHTS = [62, 30, 20, 14, 8, 5, 2, 0] as const;

/** How high the house is and how far its shadow reaches at the most, in the diagram's units. */
const SHADOW = { house: 15, most: 58 } as const;

/** The corners of the house before its turn, from the front on the left clockwise, in half sides. */
const CORNERS = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
] as const;

/** A point of the drawing. */
interface Point {
    readonly x: number;
    readonly y: number;
}

/**
 * The point in a direction from the middle.
 *
 * @param azimuth - The direction, clockwise from north, in degrees.
 * @param radius - How far, in the diagram's units.
 * @returns The point.
 */
const pointAt = (azimuth: number, radius: number): Point => {
    const angle = (azimuth * Math.PI) / 180;
    return { x: DIAGRAM.middle + radius * Math.sin(angle), y: DIAGRAM.middle - radius * Math.cos(angle) };
};

/**
 * Where a place of the sky stands in the diagram: the higher, the nearer the middle; below the horizon on its edge.
 *
 * @param place - The place.
 * @param place.azimuth - Its direction, clockwise from north, in degrees.
 * @param place.height - Its height in degrees.
 * @returns Its point, in the diagram's units.
 */
const pointOf = ({ azimuth, height }: SkyPlace): Point =>
    pointAt(azimuth, (DIAGRAM.horizon * (90 - Math.min(90, Math.max(0, height)))) / 90);

/** The path of runs, as an SVG path. */
const pathOf = (runs: readonly (readonly SkyPlace[])[]): string =>
    runs
        .map(run =>
            run
                .map((place, index) => {
                    const { x, y } = pointOf(place);
                    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
                })
                .join(' '),
        )
        .join(' ');

const pointsOf = (points: readonly Point[]): string =>
    points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

/** The corners of the turned house, moved by a step. */
function cornersOf(rotation: number, step: Point = { x: 0, y: 0 }): Point[] {
    const angle = (rotation * Math.PI) / 180;
    return CORNERS.map(([x, y]) => ({
        x: DIAGRAM.middle + DIAGRAM.house * (x * Math.cos(angle) - y * Math.sin(angle)) + step.x,
        y: DIAGRAM.middle + DIAGRAM.house * (x * Math.sin(angle) + y * Math.cos(angle)) + step.y,
    }));
}

/**
 * The outline around points, without a dent.
 *
 * @param points - The points.
 * @returns Those on the outline, in its order.
 */
function hullOf(points: readonly Point[]): Point[] {
    const sorted = [...points].sort((one, other) => one.x - other.x || one.y - other.y);
    /** Whether a point lies on the inner side of the line from the one before it to the next. */
    const isInside = (from: Point, over: Point, to: Point): boolean =>
        (over.x - from.x) * (to.y - from.y) - (over.y - from.y) * (to.x - from.x) <= 0;
    const halfOf = (along: readonly Point[]): Point[] => {
        const half: Point[] = [];
        for (const point of along) {
            while (half.length > 1 && isInside(half[half.length - 2], half[half.length - 1], point)) {
                half.pop();
            }
            half.push(point);
        }
        return half.slice(0, -1);
    };
    return [...halfOf(sorted), ...halfOf(sorted.reverse())];
}

/** Props of {@link SunOnHouse}. */
interface SunOnHouseProps {
    readonly sun: SkyPlace;
    readonly rotation: number;
    readonly id: string;
}

/**
 * The light of the sun that falls on the house, and the shadow the house throws: the lower the sun, the longer.
 *
 * @param props - See {@link SunOnHouseProps}.
 * @param props.sun - The sun, above the horizon.
 * @param props.rotation - The Hausdrehung.
 * @param props.id - What the ids of its gradients begin with.
 * @returns Both.
 */
function SunOnHouse({ sun, rotation, id }: SunOnHouseProps): ReactElement {
    const from = pointOf(sun);
    const { middle, house } = DIAGRAM;
    const reach = Math.min(SHADOW.most, SHADOW.house / Math.tan((Math.max(1, sun.height) * Math.PI) / 180));
    const end = pointAt(sun.azimuth + 180, reach);
    const step = { x: end.x - middle, y: end.y - middle };
    // As wide as the house stands across the light.
    const across = pointAt(sun.azimuth + 90, house * 1.25);
    const side = { x: across.x - middle, y: across.y - middle };
    const fade = pointAt(sun.azimuth + 180, reach + house);
    return (
        <>
            <defs>
                <linearGradient
                    id={`${id}beam`}
                    gradientUnits="userSpaceOnUse"
                    x1={from.x}
                    y1={from.y}
                    x2={middle}
                    y2={middle}
                >
                    <stop stopColor={sunLight(sun.height, 0.5)} />
                    <stop
                        offset="1"
                        stopColor={sunLight(sun.height, 0.1)}
                    />
                </linearGradient>
                <linearGradient
                    id={`${id}shadow`}
                    gradientUnits="userSpaceOnUse"
                    x1={middle}
                    y1={middle}
                    x2={fade.x}
                    y2={fade.y}
                >
                    <stop
                        stopColor="#000000"
                        stopOpacity="0.55"
                    />
                    <stop
                        offset="1"
                        stopColor="#000000"
                        stopOpacity="0"
                    />
                </linearGradient>
            </defs>
            <polygon
                data-datetime-compass-beam=""
                points={pointsOf([
                    from,
                    { x: middle + side.x, y: middle + side.y },
                    { x: middle - side.x, y: middle - side.y },
                ])}
                fill={`url(#${id}beam)`}
            />
            <polygon
                data-datetime-compass-shadow=""
                points={pointsOf(hullOf([...cornersOf(rotation), ...cornersOf(rotation, step)]))}
                fill={`url(#${id}shadow)`}
            />
        </>
    );
}

/** Props of {@link House}. */
interface HouseProps {
    readonly facts: Reported<CompassFacts>;
    readonly rotation: number;
}

/**
 * The house from above, its roof bright on the sides in the sun, its besonnte facades marked.
 *
 * @param props - See {@link HouseProps}.
 * @param props.facts - The sun now, with the facades.
 * @param props.rotation - The Hausdrehung.
 * @returns The house.
 */
function House({ facts, rotation }: HouseProps): ReactElement {
    const { label, raised } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const { lit } = sunColors(useTheme(), 'compass');
    const { middle, house } = DIAGRAM;
    const corner = (index: number): Point => ({
        x: middle + CORNERS[index % 4][0] * house,
        y: middle + CORNERS[index % 4][1] * house,
    });
    return (
        <g
            data-datetime-compass-house=""
            transform={`rotate(${rotation} ${middle} ${middle})`}
        >
            <rect
                x={middle - house}
                y={middle - house}
                width={2 * house}
                height={2 * house}
                fill={raised.second.surface}
            />
            {/* The front faces up before the turn: a short mark of its entrance. */}
            <line
                x1={middle}
                y1={middle - house}
                x2={middle}
                y2={middle - house - 5}
                stroke={ink}
                strokeWidth={2}
                strokeLinecap="round"
            />
            {/* Front, right, back and left: the edges top, right, bottom and left before the turn. */}
            {facts?.facades.map((facade, side) => (
                <polygon
                    key={`roof${facade.normal}`}
                    points={pointsOf([corner(side), corner(side + 1), { x: middle, y: middle }])}
                    fill={facade.lit ? lit : label}
                    fillOpacity={facade.lit ? 0.38 : 0.08}
                    stroke={label}
                    strokeOpacity={0.5}
                    strokeWidth={0.6}
                    strokeLinejoin="round"
                />
            ))}
            {facts?.facades.map((facade, side) => {
                const [from, to] = [corner(side), corner(side + 1)];
                return (
                    <line
                        key={facade.normal}
                        data-datetime-compass-facade=""
                        data-normal={facade.normal}
                        data-lit={facade.lit}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={facade.lit ? lit : label}
                        strokeWidth={facade.lit ? 4 : 1.5}
                        strokeLinecap="round"
                    />
                );
            })}
        </g>
    );
}

/** Props of {@link Sun}. */
interface SunProps {
    readonly facts: CompassFacts;
    readonly id: string;
}

/**
 * The sun at its place in its light; below the horizon an empty circle on the edge.
 *
 * @param props - See {@link SunProps}.
 * @param props.facts - The sun now.
 * @param props.id - What the ids of its gradients begin with.
 * @returns The sun.
 */
function Sun({ facts, id }: SunProps): ReactElement {
    const theme = useTheme();
    const { x, y } = pointOf(facts);
    const { up, height } = facts;
    const mark = lightMarkOf(height);
    const glow = [
        [0.2, 0.75],
        [0.34, 0.4],
        [0.5, 0.2],
        [0.7, 0.07],
        [1, 0],
    ] as const;
    return (
        <>
            <defs>
                <radialGradient id={`${id}glow`}>
                    {glow.map(([at, opacity]) => (
                        <stop
                            key={at}
                            offset={at}
                            stopColor={mark.light(up ? opacity : opacity * 0.6)}
                        />
                    ))}
                </radialGradient>
                <radialGradient id={`${id}core`}>
                    <stop
                        offset="0.3"
                        stopColor={mark.core}
                    />
                    <stop
                        offset="1"
                        stopColor={mark.rim}
                    />
                </radialGradient>
            </defs>
            <circle
                cx={x}
                cy={y}
                r={up ? 26 : 16}
                fill={`url(#${id}glow)`}
            />
            <circle
                data-datetime-compass-sun=""
                cx={x}
                cy={y}
                r={up ? 7 : 5}
                fill={up ? `url(#${id}core)` : 'none'}
                stroke={up ? courseColors(theme, 'compass').lineAt(height) : sunColors(theme).night}
                strokeWidth={2}
            />
        </>
    );
}

/** Props of {@link CompassDiagram}. */
export interface CompassDiagramProps {
    readonly facts: Reported<CompassFacts>;
    /** The path of the day, and the paths over the year. */
    readonly paths: { readonly day: readonly SkyPlace[][]; readonly year: readonly SkyPlace[][] };
    /** Its width and height, in px. */
    readonly size: number;
    /** The Hausdrehung. */
    readonly rotation: number;
}

/**
 * The sun-position diagram.
 *
 * @param props - See {@link CompassDiagramProps}.
 * @param props.facts - The sun now.
 * @param props.paths - The path of the day and those of the year.
 * @param props.size - Its size in px.
 * @param props.rotation - The Hausdrehung.
 * @returns The diagram with what a screen reader reads in its place.
 */
export default function CompassDiagram({ facts, paths, size, rotation }: CompassDiagramProps): ReactElement {
    const id = useId();
    const theme = useTheme();
    const { label, line, raised } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const { lineAt } = courseColors(theme, 'compass');
    const { middle, horizon } = DIAGRAM;
    const isDetailed = size >= DETAILED;
    const day = useMemo(() => pathOf(paths.day), [paths]);
    const year = useMemo(
        () => paths.year.filter((_, index) => isDetailed || index % 2 === 0).map(path => pathOf([path])),
        [paths, isDetailed],
    );
    const rim = (azimuth: number): Point => pointAt(azimuth, horizon);
    return (
        <Box sx={{ position: 'relative', flex: 'none', width: size, height: size }}>
            <DrawnPart
                value={facts}
                spoken={spokenCompass}
                sx={{ width: size, height: size }}
            >
                <Box
                    component="svg"
                    data-datetime-compass-view=""
                    viewBox={`0 0 ${DIAGRAM.size} ${DIAGRAM.size}`}
                    sx={{ display: 'block', width: size, height: size, color: ink, overflow: 'visible' }}
                >
                    <defs>
                        {/* The higher the sun, the nearer the middle: its height is the radius. */}
                        <radialGradient
                            id={`${id}path`}
                            gradientUnits="userSpaceOnUse"
                            cx={middle}
                            cy={middle}
                            r={horizon}
                        >
                            {HEIGHTS.map(height => (
                                <stop
                                    key={height}
                                    offset={(90 - height) / 90}
                                    stopColor={lineAt(height)}
                                />
                            ))}
                        </radialGradient>
                    </defs>
                    {/* The ground, a trace off the card, for light and shadow to show on. */}
                    <circle
                        cx={middle}
                        cy={middle}
                        r={horizon}
                        fill={compassGround(theme)}
                    />
                    {[1, 2].map(ring => (
                        <circle
                            key={ring}
                            cx={middle}
                            cy={middle}
                            r={(horizon * ring) / 3}
                            fill="none"
                            stroke={line}
                            strokeOpacity={0.6}
                            strokeWidth={0.8}
                        />
                    ))}
                    {year.map((path, index) => (
                        <path
                            key={index}
                            data-datetime-compass-year=""
                            d={path}
                            fill="none"
                            stroke={sunLight(20, 1)}
                            strokeOpacity={0.38}
                            strokeWidth={isDetailed ? 0.7 : 1.2}
                        />
                    ))}
                    <circle
                        data-datetime-compass-horizon=""
                        cx={middle}
                        cy={middle}
                        r={horizon}
                        fill="none"
                        stroke={label}
                        strokeWidth={1.5}
                    />
                    {isDetailed &&
                        TICKS.map(azimuth => {
                            const [from, to] = [
                                pointAt(azimuth, horizon),
                                pointAt(azimuth, horizon + (azimuth % 45 ? 3.5 : 6)),
                            ];
                            return (
                                <line
                                    key={azimuth}
                                    x1={from.x}
                                    y1={from.y}
                                    x2={to.x}
                                    y2={to.y}
                                    stroke={label}
                                    strokeWidth={1}
                                />
                            );
                        })}
                    {(size * LETTER.font) / DIAGRAM.size >= LETTER.least &&
                        MAIN_POINTS.map((point, index) => {
                            // Outside the horizon, between it and the edge of the diagram.
                            const { x, y } = pointAt(index * 90, LETTER_RADIUS);
                            return (
                                <text
                                    key={point}
                                    x={x}
                                    y={y}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fontSize={LETTER.font}
                                    fontWeight={index === 0 ? 600 : 400}
                                    fill={index === 0 ? ink : label}
                                >
                                    {translate(`datetime_richtung_kurz_${point}`)}
                                </text>
                            );
                        })}
                    {facts?.up && (
                        <SunOnHouse
                            sun={facts}
                            rotation={rotation}
                            id={id}
                        />
                    )}
                    {day && (
                        <path
                            data-datetime-compass-path=""
                            d={day}
                            fill="none"
                            stroke={`url(#${id}path)`}
                            strokeWidth={3}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}
                    {facts?.rises.map(azimuth => (
                        <circle
                            key={`rise${azimuth}`}
                            data-datetime-compass-rise=""
                            cx={rim(azimuth).x}
                            cy={rim(azimuth).y}
                            r={4}
                            fill={lineAt(0)}
                        />
                    ))}
                    {facts?.sets.map(azimuth => (
                        <circle
                            key={`set${azimuth}`}
                            data-datetime-compass-set=""
                            cx={rim(azimuth).x}
                            cy={rim(azimuth).y}
                            r={4}
                            fill={raised.first.surface}
                            stroke={lineAt(0)}
                            strokeWidth={1.75}
                        />
                    ))}
                    <House
                        facts={facts}
                        rotation={rotation}
                    />
                    {facts && (
                        <Sun
                            facts={facts}
                            id={id}
                        />
                    )}
                </Box>
            </DrawnPart>
        </Box>
    );
}
