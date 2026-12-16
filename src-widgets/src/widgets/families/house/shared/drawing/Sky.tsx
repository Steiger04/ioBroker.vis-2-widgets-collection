/**
 * The sky behind the drawn house: stars and a moon by night, the sun where it stands above the horizon.
 *
 * @module widgets/families/house/shared/drawing/Sky
 * @remarks
 * Fills the positioned element around it, in a `Drawing`. The sun climbs with its real height and sinks behind the
 * hills; without a location there is none. The moon is an ornament and says nothing of its phase.
 */
import { Box } from '@mui/material';
import { memo, type ReactElement } from 'react';

import { HORIZON } from '@/widgets/families/shared/sun';
import { ink, type DayPhase } from './dayPhase';
import { usePaint } from './paints';
import { tenth } from './pathText';

const FILL = { position: 'absolute', left: 0, top: 0, width: '100%' } as const;

/** The sun and the moon: their box and where it stands from the left. */
const BODY = { position: 'absolute', left: '7%', height: '34%', maxHeight: 150, aspectRatio: '1' } as const;

/** Scattered, but the same in every picture: left, top, radius, opacity. */
const STARS: readonly (readonly [number, number, number, number])[] = (() => {
    let seed = 7;
    const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
const NightSky = memo(function NightSky(): ReactElement {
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
        </>
    );
});

/** Props of {@link Sky}. */
export interface SkyProps {
    readonly phase: DayPhase;
    /** The height of the sun in degrees; none without a location. */
    readonly sun?: number;
}

/**
 * The sky.
 *
 * @param props - Component props, see {@link SkyProps}.
 * @param props.phase - The phase of the day.
 * @param props.sun - The height of the sun.
 * @returns The sky.
 */
export default function Sky({ phase, sun }: SkyProps): ReactElement {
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
            {phase === 'night' ? <NightSky /> : null}
            {sun !== undefined && sun > HORIZON ? (
                <Box
                    component="svg"
                    data-house-sun=""
                    viewBox="-70 -70 140 140"
                    sx={{ ...BODY, transform: 'translateY(-50%)' }}
                    style={{ top: `${sunTop(sun)}%` }}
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
        </Box>
    );
}
