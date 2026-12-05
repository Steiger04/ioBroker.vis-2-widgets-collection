/**
 * The Mondzeichen in the Tagesblick: a small disc with the part of the moon that is lit.
 *
 * @module DateTimeDayViewCollectionWidget/MoonSign
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import { useLocation } from '../lib/datetime/location';
import { moonInk, moonPhase } from '../lib/datetime/moon';
import { blackOrWhite } from '../lib/widgetFamily/colorStepping';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { MOON } from './dateNeed';

/** Props of {@link MoonSign}. */
interface MoonSignProps {
    /** The time in ms. */
    readonly at: number;
}

/**
 * The moon as it stands in the sky, in the quiet colour of the text; without a place as in the north.
 *
 * @param props - See {@link MoonSignProps}.
 * @param props.at - The time.
 * @returns The disc.
 */
export default function MoonSign({ at }: MoonSignProps): ReactElement {
    const { source, point } = useLocation();
    const { label } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const view = { south: (point?.latitude ?? 0) < 0, dark: blackOrWhite(ink) === '#fff' };
    return (
        <Box
            component="svg"
            data-datetime-moon=""
            aria-hidden
            // While its place is awaited: it would turn round.
            style={{ visibility: source !== 'none' && point === undefined ? 'hidden' : undefined }}
            viewBox="-1.1 -1.1 2.2 2.2"
            sx={{
                height: `${MOON.size}em`,
                width: `${MOON.size}em`,
                ml: `${MOON.gap}em`,
                verticalAlign: '-0.2em',
            }}
        >
            <circle
                r="1"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.12"
            />
            <path
                d={moonInk(moonPhase(at), view)}
                fill="currentColor"
                fillRule="evenodd"
            />
        </Box>
    );
}
