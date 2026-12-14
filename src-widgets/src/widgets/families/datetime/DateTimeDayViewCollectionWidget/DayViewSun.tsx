/**
 * The sun in the Tagesblick: its drawing and its times.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/DayViewSun
 */
import { Box } from '@mui/material';
import type { ComponentType, ReactElement } from 'react';

import type { PartProps, SunDrawingProps } from './dayViewPart';
import SkyBand from './SkyBand';
import SunCurve from './SunCurve';
import SunHorizon from './SunHorizon';
import { SUN_DRAWING, drawingHeight } from './sunNeed';
import SunTimes from './SunTimes';
import { sunViewName, type SunViewName } from './sunViews';

/** What is drawn; on the „Himmel im Hintergrund“ nothing here: its room is the sky's (`SkyObjects`). */
const DRAWINGS: Partial<Record<SunViewName, ComponentType<SunDrawingProps>>> = {
    tageskurve: SunCurve,
    himmelsband: SkyBand,
    horizont: SunHorizon,
};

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
    const Drawing = DRAWINGS[sunViewName(input)];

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
