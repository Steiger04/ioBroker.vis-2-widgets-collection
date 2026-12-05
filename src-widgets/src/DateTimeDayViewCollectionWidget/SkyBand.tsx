/**
 * The Himmelsband of the Tagesblick: the day as a strip of sky.
 *
 * @module DateTimeDayViewCollectionWidget/SkyBand
 */
import { Box } from '@mui/material';
import { useMemo, type ReactElement } from 'react';

import { calendarDayOf, startOfDay } from '../lib/datetime/calendarDay';
import { useLocation } from '../lib/datetime/location';
import { useNow } from '../lib/datetime/now';
import { NOW_MARK, skyAt } from '../lib/datetime/sky';
import { sunHeight } from '../lib/datetime/sun';
import { alphaOf } from '../lib/helper/colorDerivation';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { SKY_BAND } from './skyBandNeed';

import type { SunDrawingProps } from './dayViewPart';

/** How many stretches of the day the colours change evenly over: one for each quarter of an hour. */
const STRETCHES = 96;

/** How strongly the sky covers the Widget-Fläche. */
const STRENGTH = 0.9;

/**
 * The day from midnight to midnight in the colours of its sky, with the Jetzt-Marke.
 *
 * @param props - See {@link SunDrawingProps}.
 * @param props.scale - The Maßstab.
 * @param props.height - Its height in px.
 * @returns The band; its room alone without a time or a place.
 */
export default function SkyBand({ scale, height }: SunDrawingProps): ReactElement {
    const now = useNow('minute');
    const { point } = useLocation();
    const { hairline } = useNeutralColors();
    const zone = now?.zone;
    const day = now ? calendarDayOf(now.at, now.zone) : undefined;
    const sky = useMemo(() => {
        if (!point || zone === undefined || day === undefined) {
            return undefined;
        }
        const from = startOfDay(day, zone);
        const length = startOfDay(day + 1, zone) - from;
        const colors = Array.from({ length: STRETCHES + 1 }, (_, i) =>
            alphaOf(skyAt(sunHeight(from + (i / STRETCHES) * length, point)).low, STRENGTH),
        );
        return { from, length, image: `linear-gradient(to right, ${colors.join(', ')})` };
    }, [point, zone, day]);
    const passed = now && sky ? `${((now.at - sky.from) / sky.length) * 100}%` : undefined;

    return (
        <Box sx={{ position: 'relative', height, flex: 'none' }}>
            {sky && (
                <>
                    <Box
                        data-datetime-sky=""
                        style={{ backgroundImage: sky.image }}
                        sx={{
                            position: 'absolute',
                            inset: `${SKY_BAND.reach * scale}px 0`,
                            border: `1px solid ${hairline}`,
                            borderRadius: `${height}px`,
                            backgroundClip: 'padding-box',
                        }}
                    />
                    <Box
                        data-datetime-now=""
                        // At midnight it stands inside the band's end.
                        style={{ left: passed, transform: `translateX(-${passed})` }}
                        sx={{
                            position: 'absolute',
                            height: '100%',
                            width: (SKY_BAND.core + 2 * SKY_BAND.edge) * scale,
                            boxSizing: 'border-box',
                            border: `${SKY_BAND.edge * scale}px solid ${NOW_MARK.edge}`,
                            borderRadius: `${SKY_BAND.edge * 2 * scale}px`,
                            backgroundColor: NOW_MARK.core,
                        }}
                    />
                </>
            )}
        </Box>
    );
}
