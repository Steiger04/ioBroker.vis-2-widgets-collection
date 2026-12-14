/**
 * The small date of the clock face, below its centre and below its hands.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DialDate
 * @remarks
 * By the Datumsformat, in its short form where the plan gives it (ADR-0128), in the Werttext as the ring's. It is
 * drawn by the calendar day, not by the minute: a new minute leaves it as it is (ADR-0129); `ClockFace` reads the
 * day. Without a time there is no day: its room stays, empty and silent.
 */
import { Typography } from '@mui/material';
import { memo, type ReactElement } from 'react';

import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { DAY } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { dateText, spokenDate } from '@/widgets/families/datetime/shared/timeAndDate';
import type { DayRingInput } from './dayRingPlan';
import { LABEL_TEXT, TEXT_LINE } from './dayRingTexts';

/** Props of {@link DialDate}. */
export interface DialDateProps {
    /** The calendar day (`widgets/families/datetime/shared/calendarDay`); none without a time. */
    readonly day: Reported<number>;
    /** The size in px. */
    readonly font: number;
    readonly short: boolean;
    readonly input: DayRingInput;
}

/**
 * The date of a calendar day.
 *
 * @param props - See {@link DialDateProps}.
 * @param props.day - The calendar day; none without a time.
 * @param props.font - The size.
 * @param props.short - Whether it stands in its short form.
 * @param props.input - The widget's settings.
 * @returns The date.
 */
function DialDate({ day, font, short, input }: DialDateProps): ReactElement {
    return (
        <DrawnPart
            value={day}
            // A calendar day is the UTC midnight of its number.
            spoken={today => spokenDate({ at: today * DAY, zone: 'UTC' }, input.lang)}
            data-datetime-date=""
            style={{ fontSize: font }}
            sx={{ ...LABEL_TEXT, lineHeight: TEXT_LINE, whiteSpace: 'pre', textAlign: 'center' }}
        >
            <Typography
                variant="inherit"
                component="span"
            >
                {dateText(day ?? 0, input, short)}
            </Typography>
        </DrawnPart>
    );
}

export default memo(DialDate);
