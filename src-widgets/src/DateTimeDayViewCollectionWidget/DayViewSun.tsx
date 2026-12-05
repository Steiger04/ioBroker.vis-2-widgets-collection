/**
 * The sun in the Tagesblick: its drawing and its times.
 *
 * @module DateTimeDayViewCollectionWidget/DayViewSun
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import type { PartProps } from './dayViewPart';
import SkyBand from './SkyBand';
import SunCurve from './SunCurve';
import { SUN_DRAWING, drawingHeight, sunViewOf } from './sunNeed';
import SunTimes from './SunTimes';

/** On the „Himmel im Hintergrund“ there is nothing to draw here: its room is the sky's (`SkyObjects`). */
const DRAWINGS = { tageskurve: SunCurve, himmelsband: SkyBand, himmel: undefined, keine: undefined } as const;

/**
 * The drawing over the line of its times, small beside them, or the times alone.
 *
 * @param part - See {@link PartProps}.
 * @returns The sun; nothing while it is switched off or has no room.
 */
export default function DayViewSun(part: PartProps): ReactElement | null {
    const { scale, shown, input } = part;
    if (!shown.sun) {
        return null;
    }
    const height = drawingHeight(part);
    const Drawing = DRAWINGS[sunViewOf(input)];

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: shown.sun === 'small' ? 'row' : 'column',
                ...(shown.sun === 'small' && { alignItems: 'center' }),
                gap: `${SUN_DRAWING.gap * scale}px`,
            }}
        >
            {height > 0 && (
                <Box sx={{ flexGrow: 1, height }}>
                    {Drawing && (
                        <Drawing
                            scale={scale}
                            height={height}
                        />
                    )}
                </Box>
            )}
            <SunTimes {...part} />
        </Box>
    );
}
