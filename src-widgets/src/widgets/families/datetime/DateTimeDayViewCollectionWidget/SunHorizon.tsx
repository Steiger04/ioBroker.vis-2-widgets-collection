/**
 * The Horizont of the Tagesblick: a landscape under the Szenenhimmel, with the sun, the brightest stars and the moon
 * where they stand now (ADR-0145 Nr. 3, 9).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/SunHorizon
 * @remarks
 * Without words, so nothing is read out and nothing of the main display stands on it: the times of the sun beside
 * it say it all. It shows the whole round of the horizon, looking south from the northern hemisphere and north from
 * the southern, east on the left or on the right; the height over the horizon goes up to the zenith at the top.
 * The sky is painted only when the sun's height has moved by a tenth of a degree (`widgets/families/datetime/DateTimeDayViewCollectionWidget/sceneSky`), the moon
 * only for a new phase step (`widgets/families/datetime/shared/MoonPicture`); a new minute moves only what is placed. The sky of a sun
 * looks the same from every side of it, so the painted round is only moved across, round the 360°, after the sun's
 * azimuth: its brightness stays with the sun while it moves on at one height.
 */
import { Box } from '@mui/material';
import { useEffect, useId, useMemo, useRef, useState, type ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { moonInk } from '@/widgets/families/datetime/shared/moon';
import MoonPicture from '@/widgets/families/datetime/shared/MoonPicture';
import { moonLightOf, moonPosition } from '@/widgets/families/datetime/shared/moonPosition';
import {
    hillTonesOf,
    refractionOf,
    sceneSkyPixels,
    skyStepOf,
    sunDiscOf,
    type HillTones,
    type Rgb,
    type SkyDirection,
    type SunDisc,
} from './sceneSky';
import { starsOver } from './stars';
import { sunAzimuth, sunHeight, type GeoPoint } from '@/widgets/families/datetime/shared/sun';
import type { DaySun } from '@/widgets/families/datetime/shared/sunCore';
import { HORIZON } from './sunViews';

import type { SunDrawingProps } from './dayViewPart';

/** Where the horizon runs, as a part of the height from the top. */
const LINE = 0.74;

/** How far down the painted sky reaches, under the ridges, as a part of the height. */
const SKY_PART = 0.86;

/** The pixels of the painted sky: so many across, one row for so many CSS px of height, within bounds. */
const COLUMNS = 160;
const ROW_PX = 3;
const ROWS = { least: 8, most: 48 } as const;

/** The hills are drawn in a box of this width, one unit per degree of the round, and 100 high. */
const HILLS_WIDTH = 360;

/** The parts of the width the colours of the hills are worked out at. */
const HILL_STOPS = [0, 0.25, 0.5, 0.75, 1] as const;

/** Where one looks: south from the northern hemisphere, north from the southern. */
const aheadOf = ({ latitude }: GeoPoint): number => (latitude >= 0 ? 180 : 0);

/** Where a direction stands across the drawing, 0 to 1: what is ahead in the middle, behind at both ends. */
const acrossOf = (azimuth: number, ahead: number): number =>
    0.5 + (((((azimuth - ahead) % 360) + 540) % 360) - 180) / 360;

/** Where a true height stands down the drawing, as a part of its height: lifted by the air, the zenith at the top. */
const downOf = (height: number): number => LINE * (1 - Math.min(90, height + refractionOf(height)) / 90);

/** The direction of a place on the painted sky, from its place as parts of the width and the height. */
const skyDirectionOf =
    (ahead: number) =>
    (x: number, y: number): SkyDirection => ({
        azimuth: ahead + (x - 0.5) * 360,
        // Below the horizon the hills do not cover every dip: there it goes on in the colour of the horizon.
        height: Math.max(0, 90 * (1 - (y * SKY_PART) / LINE)),
    });

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

const rgba = ([r, g, b]: Rgb, alpha = 1): string =>
    `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, alpha).toFixed(3)})`;

/** A ridge across the hills as a path from the left end to the right, at a height in a box 100 high. */
const ridgeOf = (y: (x: number) => number): string => {
    let path = `M0 ${y(0).toFixed(1)}`;
    for (let x = 4; x <= HILLS_WIDTH; x += 4) {
        path += `L${x} ${y(x).toFixed(1)}`;
    }
    return path;
};

/** The three ridges, far to near: the far one just over the horizon, the near one below it. */
const RIDGES = {
    far: ridgeOf(
        x => 100 * LINE - 1.5 - 2.4 * Math.sin(x / 31 + 0.6) - 1.4 * Math.sin(x / 13 + 2.1) - 0.6 * Math.sin(x / 5.3),
    ),
    mid: ridgeOf(x => 100 * LINE + 3.5 - 2.2 * Math.sin(x / 41 + 2.4) - 1.1 * Math.sin(x / 17 + 0.4)),
    near: ridgeOf(x => 100 * LINE + 10 - 2.6 * Math.sin(x / 57 + 1.1) - 1.1 * Math.sin(x / 23 + 2.9)),
} as const;

/** A ridge closed down to the ground. */
const hillOf = (ridge: string): string => `${ridge}L${HILLS_WIDTH} 100L0 100Z`;

/** The sky of one step of the sun's height, and what is worked out from it. */
interface StepSky {
    readonly step: number;
    readonly ahead: number;
    /** The sun it was painted for. */
    readonly sun: SkyDirection;
    readonly hills: HillTones;
    readonly disc: SunDisc;
}

/**
 * A keeper of the sky: it is worked out again only once the sun's height has moved to another tenth of a degree, or
 * the view has turned.
 *
 * @returns The sky of a sun, the same object while the step and the view are.
 */
function keepStepSky(): (sun: SkyDirection, ahead: number) => StepSky {
    let kept: StepSky | undefined;
    return (sun, ahead) => {
        const step = skyStepOf(sun.height);
        if (kept?.step !== step || kept.ahead !== ahead) {
            const azimuths = HILL_STOPS.map(x => ahead + (x - 0.5) * 360);
            kept = { step, ahead, sun, hills: hillTonesOf(sun, azimuths, ahead), disc: sunDiscOf(sun.height) };
        }
        return kept;
    };
}

/**
 * The compass direction the sun's light comes from as seen from the moon, on the drawing: the angle a line from the
 * moon to the sun takes, clockwise from pointing right.
 */
function towardsSun(moon: SkyDirection, sun: SkyDirection): number {
    const r = Math.PI / 180;
    const apart = (sun.azimuth - moon.azimuth) * r;
    const across = Math.sin(apart) * Math.cos(sun.height * r);
    const up =
        Math.cos(moon.height * r) * Math.sin(sun.height * r) -
        Math.sin(moon.height * r) * Math.cos(sun.height * r) * Math.cos(apart);
    // The azimuth grows to the right on the drawing, the height upwards.
    return Math.atan2(-up, across) / r;
}

/** Props of the parts of the scene. */
interface SceneProps {
    readonly daySun: DaySun;
    readonly sun: SkyDirection;
    readonly ahead: number;
    readonly sky: StepSky;
    readonly scale: number;
    readonly height: number;
}

/** The sun's path of the day over the horizon, dotted. */
function Path({ daySun, ahead }: Pick<SceneProps, 'daySun' | 'ahead'>): ReactElement {
    const { day } = daySun;
    const path = useMemo(() => {
        let d = '';
        let last: number | undefined;
        for (let at = day.from; at <= day.to; at += 10 * 60_000) {
            const height = sunHeight(at, day.place);
            if (height < 0) {
                last = undefined;
                continue;
            }
            const x = acrossOf(sunAzimuth(at, day.place), ahead);
            d += `${last !== undefined && Math.abs(x - last) < 0.5 ? 'L' : 'M'}${(x * 1000).toFixed(1)} ${(downOf(height) * 1000).toFixed(1)}`;
            last = x;
        }
        return d;
    }, [day, ahead]);
    return (
        <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
            {path && (
                <path
                    d={path}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.32"
                    strokeWidth="1.5"
                    strokeDasharray="1 5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                />
            )}
        </svg>
    );
}

/** The brightest stars the dusk lets through, where they stand. */
function Stars({ daySun, sun, ahead, scale, height }: SceneProps): ReactElement {
    const { at } = daySun.now;
    const { place } = daySun.day;
    const stars = useMemo(() => starsOver(at, place, sun.height), [at, place, sun.height]);
    return (
        <>
            {stars.map(star => {
                const size = Math.max(1, 2.6 - 0.5 * star.magnitude) * scale;
                return (
                    <span
                        key={star.index}
                        data-datetime-horizon-star=""
                        style={{
                            position: 'absolute',
                            left: `${acrossOf(star.azimuth, ahead) * 100}%`,
                            top: downOf(star.height) * height,
                            width: size,
                            height: size,
                            transform: 'translate(-50%, -50%)',
                            borderRadius: '50%',
                            background: star.color,
                            boxShadow: star.magnitude < 1 ? `0 0 ${1.5 * size}px ${star.color}` : undefined,
                            opacity: star.light,
                        }}
                    />
                );
            })}
        </>
    );
}

/**
 * The moon where it stands, with its phase, its lit side towards the sun.
 *
 * @remarks
 * The air shines in front of the moon: until the night it only adds its light to that of the sky, so its side
 * without light is the sky itself, as by day outside. In the night its whole disc covers the stars behind it.
 */
function Moon({ daySun, sun, ahead, scale, height }: SceneProps): ReactElement | null {
    const { at } = daySun.now;
    const { place } = daySun.day;
    const moon = useMemo(() => ({ ...moonPosition(at, place), ...moonLightOf(at) }), [at, place]);
    if (moon.height + refractionOf(moon.height) < -1) {
        return null;
    }
    const dark = clamp((-sun.height - 5) / 9);
    const size = HORIZON.moon * scale;
    const isNight = dark > 0.7;
    const turn = towardsSun(moon, sun) - (moon.phase < 0.5 ? 0 : 180);
    const spot = {
        position: 'absolute',
        left: `${acrossOf(moon.azimuth, ahead) * 100}%`,
        top: downOf(moon.height) * height,
    } as const;
    return (
        <>
            <div
                style={{
                    ...spot,
                    width: 3 * size,
                    height: 3 * size,
                    transform: 'translate(-50%, -50%)',
                    borderRadius: '50%',
                    background: 'radial-gradient(closest-side, rgba(242, 238, 226, 0.45), rgba(242, 238, 226, 0))',
                    opacity: dark * moon.lit,
                }}
            />
            <svg
                data-datetime-horizon-moon=""
                viewBox="-1.1 -1.1 2.2 2.2"
                style={{
                    ...spot,
                    width: 1.1 * size,
                    height: 1.1 * size,
                    transform: 'translate(-50%, -50%)',
                    overflow: 'visible',
                    mixBlendMode: isNight ? undefined : 'screen',
                    opacity: 0.8 + 0.2 * dark,
                }}
            >
                <g transform={`rotate(${turn.toFixed(1)})`}>
                    <MoonPicture
                        phase={moon.phase}
                        diameter={size}
                        // Turned by its place in the sky instead: the light towards the sun.
                        south={false}
                        ground="sky"
                        earthshine={isNight}
                        fallback={
                            <>
                                <circle
                                    r="1"
                                    fill="#141925"
                                    opacity={isNight ? 0.9 : 0}
                                />
                                <path
                                    d={moonInk(moon.phase, { south: false, dark: false })}
                                    fill="#f2eee2"
                                />
                            </>
                        }
                    />
                </g>
            </svg>
        </>
    );
}

/** The sun disc and its glow, where it stands: red and flattened at the horizon, white high up. */
function Sun({ sun, ahead, sky, scale, height }: SceneProps): ReactElement | null {
    const { disc } = sky;
    if (!disc.shown) {
        return null;
    }
    const size = HORIZON.sun * scale;
    const glow = HORIZON.glow * scale;
    const edge = (r: number): Rgb => {
        const mu = Math.sqrt(1 - r * r);
        const [red, green, blue] = disc.color.map((c, i) => c * (1 - disc.limb[i] * (1 - mu)));
        return [red, green, blue];
    };
    const place = {
        position: 'absolute',
        left: `${acrossOf(sun.azimuth, ahead) * 100}%`,
        top: downOf(sun.height) * height,
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        mixBlendMode: 'screen',
    } as const;
    return (
        <>
            <div
                style={{
                    ...place,
                    width: glow,
                    height: glow,
                    background: `radial-gradient(circle closest-side, ${rgba(disc.color, disc.glow)} 0%, ${rgba(disc.color, disc.glow * 0.55)} 18%, ${rgba(disc.color, disc.glow * 0.2)} 45%, ${rgba(disc.color, 0)} 100%)`,
                }}
            />
            <div
                data-datetime-horizon-sun=""
                style={{
                    ...place,
                    width: size,
                    height: size * disc.flat,
                    background: `radial-gradient(closest-side, ${[0, 0.5, 0.7, 0.85, 0.95, 1]
                        .map(r => `${rgba(edge(Math.min(r, 0.999)))} ${Math.round(r * 100)}%`)
                        .join(', ')})`,
                }}
            />
        </>
    );
}

/** The hills over the sky's lower edge, farther ones in the colour of the horizon, the near ridge lit by a low sun. */
function Hills({ sun, ahead, sky }: SceneProps): ReactElement {
    const id = useId();
    const { hills, disc } = sky;
    const sunAcross = acrossOf(sun.azimuth, ahead);
    const seen = sun.height + refractionOf(sun.height);
    const rim = disc.shown ? clamp(1 - Math.abs(seen - 2) / 10) * 0.9 : 0;
    const rimAt = (x: number): number => {
        const apart = Math.abs(x - sunAcross);
        return rim * Math.max(0, 1 - Math.min(apart, 1 - apart) / 0.4);
    };
    const gradient = (name: string, tones: readonly Rgb[]): ReactElement => (
        <linearGradient
            id={`${id}${name}`}
            x2="1"
        >
            {tones.map((tone, i) => (
                <stop
                    key={i}
                    offset={HILL_STOPS[i]}
                    stopColor={rgba(tone)}
                />
            ))}
        </linearGradient>
    );
    return (
        <svg
            viewBox={`0 0 ${HILLS_WIDTH} 100`}
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
            <defs>
                {gradient('far', hills.far)}
                {gradient('mid', hills.mid)}
                {gradient('near', hills.near)}
                <linearGradient
                    id={`${id}shade`}
                    y2="1"
                    x2="0"
                >
                    <stop
                        stopColor="#000000"
                        stopOpacity="0"
                    />
                    <stop
                        offset="1"
                        stopColor="#000000"
                        stopOpacity="0.55"
                    />
                </linearGradient>
                <linearGradient
                    id={`${id}rim`}
                    gradientUnits="userSpaceOnUse"
                    x2={HILLS_WIDTH}
                    y2="0"
                >
                    {HILL_STOPS.map(x => (
                        <stop
                            key={x}
                            offset={x}
                            stopColor={rgba(disc.color)}
                            stopOpacity={rimAt(x).toFixed(2)}
                        />
                    ))}
                </linearGradient>
            </defs>
            <path
                d={hillOf(RIDGES.far)}
                fill={`url(#${id}far)`}
            />
            <path
                d={hillOf(RIDGES.mid)}
                fill={`url(#${id}mid)`}
            />
            <path
                d={hillOf(RIDGES.near)}
                fill={`url(#${id}near)`}
            />
            <path
                d={hillOf(RIDGES.near)}
                fill={`url(#${id}shade)`}
            />
            <path
                d={RIDGES.near}
                fill="none"
                stroke={`url(#${id}rim)`}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}

/**
 * The pixels of a sky twice side by side, so the round can be moved across and wraps round.
 *
 * @param pixels - RGBA, row by row.
 * @param width - Their width in pixels.
 * @param rows - Their height.
 * @returns RGBA of twice the width.
 */
function twiceAcross(pixels: Uint8ClampedArray, width: number, rows: number): Uint8ClampedArray<ArrayBuffer> {
    const row = width * 4;
    const twice = new Uint8ClampedArray(2 * row * rows);
    for (let y = 0; y < rows; y++) {
        const one = pixels.subarray(y * row, (y + 1) * row);
        twice.set(one, 2 * y * row);
        twice.set(one, (2 * y + 1) * row);
    }
    return twice;
}

/**
 * The Szenenhimmel, painted again only with a new sky; in between moved across after the sun's azimuth.
 *
 * @param props - What it is painted from.
 * @param props.sky - The sky of the sun's height step.
 * @param props.sun - The sun now.
 * @param props.height - The height of the Horizont in px.
 * @returns The canvas, twice the width of the round, its left half showing.
 */
function Sky({ sky, sun, height }: Pick<SceneProps, 'sky' | 'sun' | 'height'>): ReactElement {
    const canvas = useRef<HTMLCanvasElement>(null);
    const rows = Math.max(ROWS.least, Math.min(ROWS.most, Math.round((height * SKY_PART) / ROW_PX)));

    useEffect(() => {
        const context = canvas.current?.getContext?.('2d');
        if (!context) {
            return;
        }
        const pixels = sceneSkyPixels(sky.sun, COLUMNS, rows, skyDirectionOf(sky.ahead));
        context.putImageData(new ImageData(twiceAcross(pixels, COLUMNS, rows), 2 * COLUMNS, rows), 0, 0);
    }, [sky, rows]);

    // How far the sun has moved on since the sky was painted, as a part of the round: the round moves the other way.
    const moved = ((((sky.sun.azimuth - sun.azimuth) / 360) % 1) + 1) % 1;

    return (
        <canvas
            ref={canvas}
            width={2 * COLUMNS}
            height={rows}
            style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '200%',
                height: `${SKY_PART * 100}%`,
                transform: `translateX(${(-50 * moved).toFixed(3)}%)`,
                display: 'block',
            }}
        />
    );
}

/**
 * The Horizont.
 *
 * @param props - See {@link SunDrawingProps}.
 * @param props.scale - The Maßstab.
 * @param props.height - Its height in px.
 * @returns The landscape; its room alone without a time or a place.
 */
export default function SunHorizon({ scale, height }: SunDrawingProps): ReactElement {
    const daySun = useDaySun();
    const [skyOf] = useState(keepStepSky);
    const scene =
        daySun &&
        (() => {
            const { place } = daySun.day;
            const ahead = aheadOf(place);
            const sun = { height: daySun.height, azimuth: sunAzimuth(daySun.now.at, place) };
            return { daySun, sun, ahead, sky: skyOf(sun, ahead), scale, height };
        })();

    return (
        <Box
            data-datetime-horizon=""
            aria-hidden
            style={{ height }}
            sx={{
                position: 'relative',
                flexShrink: 0,
                overflow: 'hidden',
                borderRadius: `${HORIZON.corner * scale}px`,
                isolation: 'isolate',
            }}
        >
            {scene && (
                <>
                    <Sky {...scene} />
                    <Stars {...scene} />
                    <Path {...scene} />
                    <Moon {...scene} />
                    <Sun {...scene} />
                    <Hills {...scene} />
                </>
            )}
        </Box>
    );
}
