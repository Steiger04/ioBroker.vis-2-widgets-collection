/**
 * The sky of a Himmelsstreifen: the colours of a day at a place, one for every quarter of an hour, deeper towards the
 * top, with stars where it is night.
 *
 * @module widgets/families/datetime/shared/StripSky
 * @remarks
 * Its own part, so the strip keeps it while only the Jetzt-Marke moves: `SkyStrip` draws it memoised, and it draws
 * again only with a new day, place, theme or size.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { alphaOf } from '@/core/util/colorDerivation';
import { skyAt, skyColorAt } from '@/widgets/families/shared/sky';
import { sunHeight, type GeoPoint } from '@/widgets/families/shared/sun';

/** How many stretches of the day the colours change evenly over: one for each quarter of an hour. */
const STRETCHES = 96;

/** From which height of the strip on, in px, its sky has depth and stars: a thinner one is a line of colour. */
const DEEP = 14;

/** How strongly the sky takes on its colour high up, at its upper edge. */
const DEPTH = 0.8;

/** How many stars a whole night has, and the height of the sun, in degrees, below which they shine. */
const STARS = { count: 90, below: -9 } as const;

/** A number between 0 and 1 for each star; the steps spread them evenly without a pattern. */
const scattered = (star: number, step: number): number => (0.37 + star * step) % 1;

/** Where the sky or the track of a strip lies, and its edge. */
export interface StripBody {
    /** The colour of its Haarlinie. */
    readonly hairline: string;
    /** The height of the strip in px, the mark's reach included. */
    readonly height: number;
    /** How far the Jetzt-Marke reaches beyond it, above and below, in px. */
    readonly inset: number;
}

/**
 * The box the sky or the track of a strip fills.
 *
 * @param body - See {@link StripBody}.
 * @param body.hairline - The colour of its Haarlinie.
 * @param body.height - The height of the strip.
 * @param body.inset - The reach of the Jetzt-Marke.
 * @returns Its style.
 */
export const stripBody = ({ hairline, height, inset }: StripBody) =>
    ({
        position: 'absolute',
        inset: `${inset}px 0`,
        border: `1px solid ${hairline}`,
        borderRadius: `${height}px`,
        backgroundClip: 'padding-box',
    }) as const;

/** What the sky of a strip shows. */
export interface StripSkyProps extends StripBody {
    /** When the day starts, in ms. */
    readonly from: number;
    /** When it ends. */
    readonly to: number;
    /** Where its sun is seen from. */
    readonly place: GeoPoint;
}

/**
 * The day in the colours of its sky.
 *
 * @param props - See {@link StripSkyProps}.
 * @returns The sky.
 */
export default function StripSky(props: StripSkyProps): ReactElement {
    const { from, to, place, height, inset } = props;
    const at = (share: number): number => from + share * (to - from);
    const shares = Array.from({ length: STRETCHES + 1 }, (_, i) => i / STRETCHES);
    const isDeep = height - 2 * inset >= DEEP;
    const across = (colors: readonly string[]): string => `linear-gradient(to right, ${colors.join(', ')})`;
    const fade = 'linear-gradient(#000, transparent)';
    const body = stripBody(props);

    return (
        <>
            <Box
                data-datetime-sky=""
                style={{ backgroundImage: across(shares.map(share => skyColorAt(at(share), place))) }}
                sx={body}
            />
            {isDeep && (
                <>
                    <Box
                        data-datetime-sky-depth=""
                        style={{
                            backgroundImage: across(
                                shares.map(share => alphaOf(skyAt(sunHeight(at(share), place)).top, DEPTH) ?? ''),
                            ),
                            maskImage: fade,
                            WebkitMaskImage: fade,
                        }}
                        sx={{ ...body, borderColor: 'transparent' }}
                    />
                    <Box
                        component="svg"
                        sx={{
                            ...body,
                            borderColor: 'transparent',
                            width: '100%',
                            height: `calc(100% - ${2 * inset}px)`,
                        }}
                    >
                        {Array.from({ length: STARS.count }, (_, star) => {
                            const across = scattered(star, 0.618034);
                            return sunHeight(at(across), place) < STARS.below ? (
                                <circle
                                    key={star}
                                    cx={`${(across * 100).toFixed(2)}%`}
                                    cy={`${(12 + scattered(star, 0.754878) * 72).toFixed(1)}%`}
                                    r={0.45 + scattered(star, 0.56984) ** 3 * 0.75}
                                    fill="#ffffff"
                                    opacity={0.35 + scattered(star, 0.324718) * 0.6}
                                />
                            ) : null;
                        })}
                    </Box>
                </>
            )}
        </>
    );
}
