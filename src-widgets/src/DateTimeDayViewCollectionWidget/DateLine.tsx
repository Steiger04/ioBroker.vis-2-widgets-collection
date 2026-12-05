/**
 * The date in the Tagesblick, with its calendar week and the moon.
 *
 * @module DateTimeDayViewCollectionWidget/DateLine
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { calendarDayOf, isoWeekOf } from '../lib/datetime/calendarDay';
import { formatDate } from '../lib/datetime/dateFormat';
import { useNow } from '../lib/datetime/now';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { DATE_HEIGHT, DATE_LINE, DATE_TEXT, dateFormatOf, showsDate, showsMoon, showsWeek, weekText } from './dateNeed';
import MoonSign from './MoonSign';
import type { PartProps } from './dayViewPart';

/**
 * The date in the form its plan gives it, the calendar week and the moon.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The line; nothing while the date is switched off or has no room.
 */
export default function DateLine({ scale, input }: PartProps): ReactElement | null {
    const now = useNow('minute');
    const { label } = useNeutralColors();
    if (!showsDate(input)) {
        return null;
    }
    const day = now ? calendarDayOf(now.at, now.zone) : 0;

    return (
        <Box
            data-datetime-date=""
            // Without a time there is no day: its room stays.
            style={{ visibility: now ? undefined : 'hidden', fontSize: DATE_LINE.date * scale }}
            sx={{
                ...DATE_TEXT,
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                columnGap: `${DATE_LINE.gap * scale}px`,
                lineHeight: DATE_HEIGHT,
                whiteSpace: 'pre',
            }}
        >
            <Typography
                variant="inherit"
                component="span"
            >
                {formatDate(day, dateFormatOf(input, input.shortDate))}
            </Typography>
            {showsWeek(input) && ' '}
            {(showsWeek(input) || showsMoon(input)) && (
                <Typography
                    variant="inherit"
                    component="span"
                    sx={{ fontSize: DATE_LINE.week * scale, color: label }}
                >
                    {showsWeek(input) && weekText(isoWeekOf(day))}
                    {showsMoon(input) && <MoonSign at={now?.at ?? 0} />}
                </Typography>
            )}
        </Box>
    );
}
