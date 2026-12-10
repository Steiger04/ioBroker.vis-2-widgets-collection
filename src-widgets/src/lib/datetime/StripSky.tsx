/**
 * The sky of a Himmelsstreifen: the colours of a day at a place, one for every quarter of an hour.
 *
 * @module lib/datetime/StripSky
 * @remarks
 * Its own part, so the strip keeps it while only the Jetzt-Marke moves: `SkyStrip` draws it memoised, and it draws
 * again only with a new day, place, theme or size.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { skyColorAt } from './sky';
import type { GeoPoint } from './sun';

/** How many stretches of the day the colours change evenly over: one for each quarter of an hour. */
const STRETCHES = 96;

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
    const { from, to, place } = props;
    const colors = Array.from({ length: STRETCHES + 1 }, (_, i) =>
        skyColorAt(from + (i / STRETCHES) * (to - from), place),
    );
    return (
        <Box
            data-datetime-sky=""
            style={{ backgroundImage: `linear-gradient(to right, ${colors.join(', ')})` }}
            sx={stripBody(props)}
        />
    );
}
