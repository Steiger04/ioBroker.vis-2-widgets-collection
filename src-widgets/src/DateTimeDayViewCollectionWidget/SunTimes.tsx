/**
 * Sunrise, sunset and the length of the day in the Tagesblick: the words beside the drawing of the sun.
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
import { SUN_LINE, SUN_TEXT, isTimesStacked, stackedTimes, sunFont } from './sunNeed';

import type { PartProps } from './dayViewPart';
import Spoken from './Spoken';
import { spokenSunTimes } from './spokenTexts';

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

/** „13 Std. 26 Min.“, `long`: „13 Stunden 26 Minuten“ */
const lengthOfDay = (light: number, lang: string, unitDisplay: 'short' | 'long'): string =>
    (
        [
            ['hour', Math.floor(light / (60 * MINUTE))],
            ['minute', (light / MINUTE) % 60],
        ] as const
    )
        .map(([unit, count]) => new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay }).format(count))
        .join(' ');

/**
 * When the sun rises and sets, in a line or beside a small drawing one below the other; in Voll with the
 * length of the day where there is room.
 *
 * @param part - See {@link PartProps}.
 * @returns The times.
 */
export default function SunTimes(part: PartProps): ReactElement {
    const { scale, shown, input } = part;
    const { lang, data } = input;
    const now = useNow('minute');
    const { point } = useLocation();
    const sun = useSunDay(now, point);
    const quiet = neutralColors(useTheme()).label;
    // On the sky there is one text colour, for the arrows too.
    const sky = useCardSurface();

    const fontSize = sunFont(scale);
    const isStacked = isTimesStacked(part);
    const hasLength = !isStacked && shown.sun !== 'times';
    /** The next that is still to come, else the last: the sun may set twice a day. */
    const written = (times: readonly number[] = []): string | undefined => {
        const at = times.find(time => now && time > now.at) ?? times[times.length - 1];
        return at === undefined || !now
            ? undefined
            : formatTimeOfDay(at, { lang, hours: data.stundenformat, zone: now.zone });
    };
    const rise = written(sun?.rises);
    const set = written(sun?.sets);
    const polar = sun && !rise && !set && translate(sun.light ? 'datetime_polartag' : 'datetime_polarnacht');
    const spoken = (): string =>
        sun
            ? polar || spokenSunTimes(rise, set, hasLength && lengthOfDay(sun.light, lang, 'long'))
            : translate('datetime_vorlesen_sonnenzeiten_unbekannt');
    const isAwaited = !now || point === undefined;
    const arrow = { fontSize: '1em', color: sky?.text ?? quiet, mr: `${SUN_LINE.arrow - 1}em` };
    const line = { fontSize, lineHeight: isStacked ? SUN_LINE.stacked : SUN_LINE.height };

    // The length of the day wraps into a line that is not there as soon as there is no room for it.
    return (
        <>
            {!isAwaited && <Spoken>{spoken()}</Spoken>}
            <Box
                data-datetime-sun=""
                aria-hidden
                // Without a time, or while the place is awaited: its room stays, nothing flashes up.
                style={{ visibility: isAwaited ? 'hidden' : undefined }}
                sx={{
                    ...SUN_TEXT,
                    display: 'flex',
                    flexWrap: 'wrap',
                    flexShrink: 0,
                    justifyContent: 'space-between',
                    columnGap: `${SUN_LINE.gap * fontSize}px`,
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    ...(isStacked ? { width: stackedTimes(part) } : { height: SUN_LINE.height * fontSize }),
                }}
            >
                <Typography
                    variant="inherit"
                    component="span"
                    sx={{
                        ...line,
                        display: 'flex',
                        flexDirection: isStacked ? 'column' : 'row',
                        columnGap: `${SUN_LINE.gap}em`,
                        ml: shown.sun === 'small' ? 'auto' : undefined,
                        '& > span': { display: 'flex', alignItems: 'center' },
                    }}
                >
                    {polar || (
                        <>
                            <span>
                                <SunriseIcon sx={arrow} />
                                {rise ?? '–'}
                            </span>{' '}
                            <span>
                                <SunsetIcon sx={arrow} />
                                {set ?? '–'}
                            </span>
                        </>
                    )}
                </Typography>
                {hasLength && sun && !polar && (
                    <>
                        {' '}
                        <Typography
                            variant="inherit"
                            component="span"
                            sx={{ ...line, color: quiet }}
                        >
                            {lengthOfDay(sun.light, lang, 'short')}
                        </Typography>
                    </>
                )}
            </Box>
        </>
    );
}
