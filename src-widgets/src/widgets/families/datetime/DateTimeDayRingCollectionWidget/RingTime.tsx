/**
 * The time of day in the centre of the 24-hour ring.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingTime
 * @remarks
 * Hours and minutes in Ziffernplätze ({@link module:widgets/families/datetime/shared/Digits}), in the Werttext; beside them smaller the
 * seconds and AM or PM. It reads „now“ by the second only while it shows seconds.
 */
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { colonBlink } from '@/widgets/families/datetime/shared/blink';
import Digits from '@/widgets/families/datetime/shared/Digits';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { TIME_TEXT, spokenTime, timeParts } from '@/widgets/families/datetime/shared/timeAndDate';
import type { DayRingInput } from './dayRingPlan';
import { TIME_ASIDE, TIME_LINE } from './dayRingTexts';

/** Props of {@link RingTime}. */
export interface RingTimeProps {
    /** The size of hours and minutes in px. */
    readonly font: number;
    readonly seconds: boolean;
    readonly input: DayRingInput;
}

/**
 * The time: hours and minutes, beside them the seconds and AM or PM; „––:––“ without a time.
 *
 * @param props - See {@link RingTimeProps}.
 * @param props.font - The size of hours and minutes.
 * @param props.seconds - Whether it shows the seconds.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The time.
 */
export default function RingTime({ font, seconds: showsSeconds, input }: RingTimeProps): ReactElement {
    const { textWidths } = input;
    const now = useNow(showsSeconds ? 'second' : 'minute');
    const { at, zone } = now ?? { at: 0, zone: 'UTC' };
    const { time, seconds, period, periodFirst } = timeParts(at, zone, input);
    const blank = !now;
    const aside = font * TIME_ASIDE.font;
    const halfOfDay = period && (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: aside, lineHeight: TIME_LINE, visibility: now ? undefined : 'hidden' }}
        >
            {period}
        </Typography>
    );

    return (
        <DrawnPart
            value={now}
            spoken={moment => spokenTime(moment, input)}
            missing={spokenTime(null, input)}
            data-datetime-clock=""
            sx={{
                ...TIME_TEXT,
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'center',
                columnGap: `${TIME_ASIDE.gap * font}px`,
                whiteSpace: 'nowrap',
            }}
        >
            {periodFirst && <>{halfOfDay} </>}
            <Digits
                text={time}
                font={font}
                line={TIME_LINE}
                textWidths={textWidths}
                blank={blank}
                blink={colonBlink(input.data)}
            />
            {showsSeconds && (
                <>
                    {' '}
                    <Digits
                        text={seconds}
                        font={aside}
                        line={TIME_LINE}
                        textWidths={textWidths}
                        blank={blank}
                    />
                </>
            )}
            {!periodFirst && period && <> {halfOfDay}</>}
        </DrawnPart>
    );
}
