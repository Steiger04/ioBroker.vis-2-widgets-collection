/**
 * The tile of the Kalender: the Blicktag as a text, its day of the month the Hauptanzeige, the month above it and
 * the weekday below.
 *
 * @module DateTimeCalendarCollectionWidget/CalendarTile
 * @remarks
 * The size ticket gives it its Feiertag and its count of Termine where they fit.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { dateOf } from '../lib/datetime/calendarDay';
import { formatterOf } from '../lib/datetime/formatters';

/** Props of {@link CalendarTile}. */
interface CalendarTileProps {
    /** The day it shows; none while there is no today. */
    readonly day: number | undefined;
}

/**
 * The tile.
 *
 * @param props - See {@link CalendarTileProps}.
 * @param props.day - The day it shows.
 * @returns Month, day and weekday, stacked; a dash without a day.
 */
export default function CalendarTile({ day }: CalendarTileProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const part = (options: Intl.DateTimeFormatOptions): string =>
        day === undefined ? '' : formatterOf(lang, { ...options, timeZone: 'UTC' }).format(dateOf(day));

    return (
        <Box
            data-calendar-tile=""
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Box sx={{ fontSize: 12 }}>{part({ month: 'short' })}</Box>
            <Box sx={{ fontSize: 28, lineHeight: 1.1 }}>{day === undefined ? '–' : part({ day: 'numeric' })}</Box>
            <Box sx={{ fontSize: 12 }}>{part({ weekday: 'short' })}</Box>
        </Box>
    );
}
