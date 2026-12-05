/**
 * The date in the centre of the 24-hour ring, below the time.
 *
 * @module DateTimeDayRingCollectionWidget/RingDate
 * @remarks
 * By the Datumsformat, in its short form where the plan gives it (ADR-0128), in the Werttext. Without a time there
 * is no day: its room stays, empty and silent.
 */
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { calendarDayOf } from '../lib/datetime/calendarDay';
import DrawnPart from '../lib/datetime/DrawnPart';
import { useNow } from '../lib/datetime/now';
import { dateText, spokenDate } from '../lib/datetime/timeAndDate';
import type { DayRingInput } from './dayRingPlan';
import { LABEL_TEXT, TEXT_LINE } from './dayRingTexts';

/** Props of {@link RingDate}. */
export interface RingDateProps {
    /** The size in px. */
    readonly font: number;
    readonly short: boolean;
    readonly input: DayRingInput;
}

/**
 * The date.
 *
 * @param props - See {@link RingDateProps}.
 * @param props.font - The size.
 * @param props.short - Whether it stands in its short form.
 * @param props.input - The widget's settings.
 * @returns The date.
 */
export default function RingDate({ font, short, input }: RingDateProps): ReactElement {
    const now = useNow('minute');
    const day = now ? calendarDayOf(now.at, now.zone) : 0;

    return (
        <DrawnPart
            value={now}
            spoken={today => spokenDate(today, input.lang)}
            data-datetime-date=""
            style={{ fontSize: font }}
            sx={{ ...LABEL_TEXT, lineHeight: TEXT_LINE, whiteSpace: 'pre', textAlign: 'center' }}
        >
            <Typography
                variant="inherit"
                component="span"
            >
                {dateText(day, input, short)}
            </Typography>
        </DrawnPart>
    );
}
