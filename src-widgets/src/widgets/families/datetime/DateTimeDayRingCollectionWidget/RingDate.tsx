/**
 * The date in the centre of the 24-hour ring, below the time.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingDate
 * @remarks
 * By the Datumsformat, in its short form where the plan gives it (ADR-0128), in the Werttext. Without a time there
 * is no day: its room stays, empty and silent.
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { dateText, spokenDate } from '@/widgets/families/datetime/shared/timeAndDate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { DayRingInput } from './dayRingPlan';
import { LABEL_TEXT, OPEN_SIGN, TEXT_LINE } from './dayRingTexts';

/** Props of {@link RingDate}. */
export interface RingDateProps {
    /** The size in px. */
    readonly font: number;
    readonly short: boolean;
    /** Whether the open symbol stands beside it: a tap opens the Mini-Dialog. */
    readonly open: boolean;
    readonly input: DayRingInput;
}

/**
 * The date.
 *
 * @param props - See {@link RingDateProps}.
 * @param props.font - The size.
 * @param props.short - Whether it stands in its short form.
 * @param props.open - Whether the open symbol stands beside it.
 * @param props.input - The widget's settings.
 * @returns The date.
 */
export default function RingDate({ font, short, open, input }: RingDateProps): ReactElement {
    const now = useNow('minute');
    const { label } = useNeutralColors();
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
            {open && (
                <OpenInFull
                    data-datetime-open=""
                    sx={{
                        width: `${OPEN_SIGN.size}em`,
                        height: `${OPEN_SIGN.size}em`,
                        ml: `${OPEN_SIGN.gap}em`,
                        verticalAlign: '-0.15em',
                        color: label,
                    }}
                />
            )}
        </DrawnPart>
    );
}
