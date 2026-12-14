/**
 * Sunrise, sunset and the length of the day in the Tagesblick: the words beside the drawing of the sun.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/SunTimes
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { HOUR, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { spokenSunTimes, sunTimesOf } from '@/widgets/families/datetime/shared/sunTimes';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { PartProps } from './dayViewPart';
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
    const { rise, set, polar } = sunTimesOf(daySun, input);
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
