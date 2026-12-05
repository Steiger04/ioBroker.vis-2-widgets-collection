/**
 * Sunrise, sunset and the length of the day in the Tagesblick: the words beside the drawing of the sun.
 *
 * @module DateTimeDayViewCollectionWidget/SunTimes
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import { useDaySun } from '../lib/datetime/daySun';
import DrawnPart from '../lib/datetime/DrawnPart';
import { HOUR, MINUTE } from '../lib/datetime/durations';
import { timeText } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { PartProps } from './dayViewPart';
import { spokenSunTimes } from './spokenTexts';
import { SUN_LINE, SUN_TEXT, isTimesStacked, stackedTimes, sunFont } from './sunNeed';

/** „13 Std. 26 Min.“, `long`: „13 Stunden 26 Minuten“ */
const lengthOfDay = (light: number, lang: string, unitDisplay: 'short' | 'long'): string =>
    (
        [
            ['hour', Math.floor(light / HOUR)],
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
    const { lang } = input;
    // Without a time, or while the place is awaited, its room stays empty; without a place the sun is missing.
    const daySun = useDaySun();
    const daylight = daySun?.day;
    const { label } = useNeutralColors();
    // On the sky there is one text colour, for the arrows too.
    const sky = useCardSurface();

    const fontSize = sunFont(scale);
    const isStacked = isTimesStacked(part);
    const hasLength = !isStacked && shown.sun !== 'times';
    /** The next that is still to come, else the last: the sun may set twice a day. */
    const written = (times: readonly number[] = []): string | undefined => {
        const at = times.find(time => daySun && time > daySun.now.at) ?? times[times.length - 1];
        return at === undefined || !daySun ? undefined : timeText(at, daySun.now.zone, input);
    };
    const rise = written(daylight?.rises);
    const set = written(daylight?.sets);
    const polar = daylight && !rise && !set && translate(daylight.light ? 'datetime_polartag' : 'datetime_polarnacht');
    const arrow = { fontSize: '1em', color: sky?.text ?? label, mr: `${SUN_LINE.arrow - 1}em` };
    const line = { fontSize, lineHeight: isStacked ? SUN_LINE.stacked : SUN_LINE.height };

    // The length of the day wraps into a line that is not there as soon as there is no room for it.
    return (
        <DrawnPart
            value={daySun}
            spoken={({ day: { light } }) =>
                polar || spokenSunTimes(rise, set, hasLength && lengthOfDay(light, lang, 'long'))
            }
            missing={translate('datetime_vorlesen_sonnenzeiten_unbekannt')}
            data-datetime-sun=""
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
            {hasLength && daylight && !polar && (
                <>
                    {' '}
                    <Typography
                        variant="inherit"
                        component="span"
                        sx={{ ...line, color: label }}
                    >
                        {lengthOfDay(daylight.light, lang, 'short')}
                    </Typography>
                </>
            )}
        </DrawnPart>
    );
}
