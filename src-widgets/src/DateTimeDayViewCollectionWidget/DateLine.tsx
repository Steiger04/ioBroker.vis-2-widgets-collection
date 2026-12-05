/**
 * The date in the Tagesblick, with its calendar week and the moon or the open symbol.
 *
 * @module DateTimeDayViewCollectionWidget/DateLine
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { calendarDayOf, isoWeekOf } from '../lib/datetime/calendarDay';
import { formatDate } from '../lib/datetime/dateFormat';
import { useNow } from '../lib/datetime/now';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { DATE_HEIGHT, DATE_LINE, DATE_TEXT, MOON, dateFormatOf, isWeekBelow, weekText } from './dateNeed';
import MoonSign from './MoonSign';
import type { PartProps } from './dayViewPart';
import Spoken from './Spoken';
import { spokenDateLine } from './spokenTexts';

/**
 * The date in the form its plan gives it, the calendar week and the moon or the open symbol.
 *
 * @param part - See {@link PartProps}.
 * @returns The line; nothing while the date is switched off or has no room.
 */
export default function DateLine(part: PartProps): ReactElement | null {
    const { scale, shown, input } = part;
    const { date, dateLines = 1, week, moon, open } = shown;
    const now = useNow('minute');
    const { label } = useNeutralColors();
    if (!date) {
        return null;
    }
    const day = now ? calendarDayOf(now.at, now.zone) : 0;

    return (
        <>
            {now && <Spoken>{spokenDateLine(now, input.lang, shown)}</Spoken>}
            <Box
                data-datetime-date=""
                aria-hidden
                // Without a time there is no day: its room stays.
                style={{ visibility: now ? undefined : 'hidden', fontSize: DATE_LINE.date * scale }}
                sx={{
                    ...DATE_TEXT,
                    display: 'flex',
                    ...(isWeekBelow(part) ? { flexDirection: 'column' } : { alignItems: 'baseline' }),
                    justifyContent: 'space-between',
                    columnGap: `${DATE_LINE.gap * scale}px`,
                    lineHeight: DATE_HEIGHT,
                    whiteSpace: dateLines > 1 ? 'pre-wrap' : 'pre',
                }}
            >
                <Typography
                    variant="inherit"
                    component="span"
                >
                    {formatDate(day, dateFormatOf(input, date === 'short'))}
                </Typography>
                {week && ' '}
                {(week || moon || open) && (
                    <Typography
                        variant="inherit"
                        component="span"
                        sx={{ fontSize: DATE_LINE.week * scale, color: label }}
                    >
                        {week && weekText(isoWeekOf(day))}
                        {moon && <MoonSign at={now?.at ?? 0} />}
                        {open && (
                            <OpenInFull
                                data-datetime-open=""
                                sx={{
                                    fontSize: `${MOON.size}em`,
                                    ml: `${MOON.gap}em`,
                                    verticalAlign: '-0.2em',
                                }}
                            />
                        )}
                    </Typography>
                )}
            </Box>
        </>
    );
}
