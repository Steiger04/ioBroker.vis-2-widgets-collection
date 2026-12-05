/**
 * Sunrise, sunset and the length of the day in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/SunTimes
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Box, Typography, useTheme } from '@mui/material';
import { useMemo, type ReactElement } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import { calendarDayOf, startOfDay } from '../lib/datetime/calendarDay';
import { useLocation } from '../lib/datetime/location';
import type { Reported } from '../lib/datetime/missing';
import { useNow, type Now } from '../lib/datetime/now';
import { sunDay, type GeoPoint, type SunDay } from '../lib/datetime/sun';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import { translate } from '../lib/translate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import { SUN_LINE, SUN_TEXT, sunFont, sunNeed } from './sunNeed';

import type { PartProps } from './dayViewPart';

const MINUTE = 60_000;

/** The sun of the day the widget shows; nothing without a time or a place. */
function useSunDay(now: Reported<Now>, point: Reported<GeoPoint>): SunDay | undefined {
    const zone = now?.zone;
    const day = now ? calendarDayOf(now.at, now.zone) : undefined;
    return useMemo(
        () =>
            point && zone !== undefined && day !== undefined
                ? sunDay(startOfDay(day, zone), startOfDay(day + 1, zone), point)
                : undefined,
        [point, zone, day],
    );
}

/** „13 Std. 26 Min.“ */
const lengthOfDay = (light: number, lang: string): string =>
    (
        [
            ['hour', Math.floor(light / (60 * MINUTE))],
            ['minute', (light / MINUTE) % 60],
        ] as const
    )
        .map(([unit, count]) => new Intl.NumberFormat(lang, { style: 'unit', unit }).format(count))
        .join(' ');

/**
 * The line of the sun: when it rises and sets, beside it the length of the day where there is room.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The line.
 */
export default function SunTimes({ scale, input }: PartProps): ReactElement | null {
    const { lang, data } = input;
    const now = useNow('minute');
    const { point } = useLocation();
    const sun = useSunDay(now, point);
    const quiet = neutralColors(useTheme()).label;
    // On the sky there is one text colour, for the arrows too.
    const sky = useCardSurface();
    if (!sunNeed(scale, input)) {
        return null;
    }

    const font = { fontSize: sunFont(scale), lineHeight: SUN_LINE.height };
    /** The next that is still to come, else the last: the sun may set twice a day. */
    const written = (times: readonly number[] = []): string => {
        const at = times.find(time => now && time > now.at) ?? times[times.length - 1];
        return at === undefined || !now
            ? '–'
            : formatTimeOfDay(at, { lang, hours: data.stundenformat, zone: now.zone });
    };
    const polar = sun && !sun.rises.length && !sun.sets.length;
    const arrow = { fontSize: '1em', color: sky?.text ?? quiet, mr: `${SUN_LINE.arrow - 1}em` };

    // The length of the day wraps into a line that is not there as soon as there is no room for it.
    return (
        <Box
            data-datetime-sun=""
            // Without a time, or while the place is awaited: its room stays, nothing flashes up.
            style={{ visibility: now && point !== undefined ? undefined : 'hidden' }}
            sx={{
                ...SUN_TEXT,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                columnGap: `${SUN_LINE.gap * font.fontSize}px`,
                height: SUN_LINE.height * font.fontSize,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
            }}
        >
            <Typography
                variant="inherit"
                component="span"
                sx={{ ...font, display: 'flex', alignItems: 'center' }}
            >
                {polar ? (
                    translate(sun.light ? 'datetime_polartag' : 'datetime_polarnacht')
                ) : (
                    <>
                        <SunriseIcon sx={arrow} />
                        {written(sun?.rises)} <SunsetIcon sx={{ ...arrow, ml: `${SUN_LINE.gap}em` }} />
                        {written(sun?.sets)}
                    </>
                )}
            </Typography>
            {sun && !polar && (
                <>
                    {' '}
                    <Typography
                        variant="inherit"
                        component="span"
                        sx={{ ...font, color: quiet }}
                    >
                        {lengthOfDay(sun.light, lang)}
                    </Typography>
                </>
            )}
        </Box>
    );
}
