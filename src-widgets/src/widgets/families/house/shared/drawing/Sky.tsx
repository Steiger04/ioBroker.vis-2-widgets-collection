/**
 * The sky behind the drawn house: stars and a moon by night, the sun where it stands above the horizon, and clouds.
 *
 * @module widgets/families/house/shared/drawing/Sky
 * @remarks
 * Fills the positioned element around it, in a `Drawing`. The sun climbs with its real height and sinks behind the
 * hills; without a location there is none. The moon is an ornament and says nothing of its phase; a drawing that hangs up
 * its own has none here. Where it rains, snows
 * or hails the clouds close the sky: neither sun nor stars are to be seen.
 */
import { Box } from '@mui/material';
import { memo, type ReactElement } from 'react';

import { HORIZON } from '@/widgets/families/shared/sun';
import { ink, type DayPhase } from './dayPhase';
import { cloudsOf, seenSun, useDrawnOutside } from './outside';
import { usePaint } from './paints';
import { scattered, tenth } from './pathText';

const FILL = { position: 'absolute', left: 0, top: 0, width: '100%' } as const;

/** The sun and the moon: their box and where it stands from the left. */
const BODY = { position: 'absolute', left: '7%', height: '34%', maxHeight: 150, aspectRatio: '1' } as const;

/** Scattered, but the same in every picture: left, top, radius, opacity. */
const STARS: readonly (readonly [number, number, number, number])[] = (() => {
    const next = scattered(7);
    return Array.from({ length: 110 }, () => [
        tenth(next() * 100),
        tenth(next() ** 1.4 * 62),
        tenth((0.5 + next() * 1.2) * 0.85),
        tenth(0.3 + next() * 0.7),
    ]);
})();

/** The height of the sun in degrees and where its middle stands from the top, in percent, between them in line. */
const CLIMB = [
    [HORIZON, 78],
    [6, 46],
    [60, 18],
] as const;

/** Where the middle of the sun stands from the top, in percent. */
function sunTop(height: number): number {
    const to = CLIMB.findIndex(([step]) => height < step);
    if (to < 1) {
        return CLIMB[CLIMB.length - 1][1];
    }
    const [fromHeight, fromTop] = CLIMB[to - 1];
    const [toHeight, toTop] = CLIMB[to];
    return Math.round(fromTop + ((height - fromHeight) / (toHeight - fromHeight)) * (toTop - fromTop));
}

/** The moon among the stars. */
const NightSky = memo(function NightSky({ moon }: { moon: boolean }): ReactElement {
    const paint = usePaint();
    return (
        <>
            <Box
                component="svg"
                sx={{ ...FILL, height: '70%' }}
                fill="#fff"
            >
                {STARS.map(([left, top, radius, opacity], index) => (
                    <circle
                        key={index}
                        cx={`${left}%`}
                        cy={`${top}%`}
                        r={radius}
                        opacity={opacity}
                    />
                ))}
            </Box>
            {moon ? (
                <Box
                    component="svg"
                    viewBox="-70 -70 140 140"
                    sx={{ ...BODY, top: '5%' }}
                >
                    <circle
                        r={68}
                        fill={paint('halo')}
                    />
                    <circle
                        r={23}
                        fill="#274a78"
                    />
                    <path
                        d="M0-23A23 23 0 0 1 0 23A9 23 0 0 0 0-23"
                        fill="#f4f8ff"
                    />
                </Box>
            ) : null}
        </>
    );
});

/** A cloud: where it stands and how large. */
type Puff = readonly [x: number, y: number, size: number];

/** The clouds, the far ones behind the near ones. */
const CLOUDS: Readonly<Record<'some' | 'closed', Readonly<Record<'cloudFar' | 'cloud', readonly Puff[]>>>> = {
    some: {
        cloudFar: [[640, 92, 1.1]],
        cloud: [
            [205, 122, 1.25],
            [800, 74, 1.4],
            [430, 56, 0.8],
        ],
    },
    closed: {
        cloudFar: [
            [40, 44, 1.7],
            [330, 30, 1.8],
            [610, 42, 1.9],
            [900, 34, 1.8],
        ],
        cloud: [
            [180, 66, 1.5],
            [490, 78, 1.6],
            [770, 82, 1.5],
            [980, 84, 1.4],
        ],
    },
};

/** The clouds; they drift for a while. */
const Clouds = memo(function Clouds({ cover }: { cover: keyof typeof CLOUDS }): ReactElement {
    return (
        <Box
            component="svg"
            className="house-drift"
            data-house-clouds={cover}
            viewBox="0 0 1000 300"
            preserveAspectRatio="xMidYMin slice"
            // Wider than the sky by what they drift; in a tall picture no larger than it is wide enough for.
            sx={{ position: 'absolute', left: '-4%', top: 0, width: '108%', aspectRatio: '2.2', maxHeight: '62%' }}
        >
            {(['cloudFar', 'cloud'] as const).flatMap(color =>
                CLOUDS[cover][color].map(([x, y, size]) => (
                    <path
                        key={`${color}${x}`}
                        transform={`translate(${x} ${y}) scale(${size})`}
                        d="M-84 20a26 26 0 0 1 4-51 40 40 0 0 1 70-21 33 33 0 0 1 54 14 28 28 0 0 1 36 30 15 15 0 0 1-4 28z"
                        fill={ink(color)}
                    />
                )),
            )}
        </Box>
    );
});

/** Props of {@link Sky}. */
export interface SkyProps {
    readonly phase: DayPhase;
    /** The height of the sun in degrees; none without a location. */
    readonly sun?: number;
    /** Whether the moon of the night hangs there. */
    readonly moon?: boolean;
}

/**
 * The sky.
 *
 * @param props - Component props, see {@link SkyProps}.
 * @param props.phase - The phase of the day.
 * @param props.sun - The height of the sun.
 * @param props.moon - Whether the moon of the night hangs there.
 * @returns The sky.
 */
export default function Sky({ phase, sun, moon = true }: SkyProps): ReactElement {
    const outside = useDrawnOutside();
    const clouds = cloudsOf(outside);
    const height = seenSun({ sun, outside });
    return (
        <Box
            aria-hidden
            data-house-sky={phase}
            sx={{
                ...FILL,
                height: '100%',
                background: `linear-gradient(${ink('skyTop')}, ${ink('skyMiddle')} 55%, ${ink('skyLow')})`,
            }}
        >
            {phase === 'night' && clouds !== 'closed' ? <NightSky moon={moon} /> : null}
            {height !== undefined ? (
                <Box
                    component="svg"
                    data-house-sun=""
                    viewBox="-70 -70 140 140"
                    sx={{ ...BODY, transform: 'translateY(-50%)' }}
                    style={{ top: `${sunTop(height)}%` }}
                >
                    <circle
                        r={52}
                        fill="#ffe6b0"
                        opacity={0.3}
                    />
                    <circle
                        r={25}
                        fill="#fff3cf"
                    />
                </Box>
            ) : null}
            {clouds === 'none' ? null : <Clouds cover={clouds} />}
        </Box>
    );
}
