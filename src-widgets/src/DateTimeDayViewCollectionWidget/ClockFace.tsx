/**
 * The time of day in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/ClockFace
 * @remarks
 * Its digits stand in Ziffernplätze ({@link module:lib/datetime/Digits}); how they are arranged — seconds and AM
 * or PM beside them, hours above minutes, the tile — is the Tagesblick's.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import { useNow } from '../lib/datetime/now';
import { TIME_TEXT, spokenTime, timeParts } from '../lib/datetime/timeAndDate';
import { CLOCK_GAP, CLOCK_LINE, CLOCK_STACKED, asideFont } from './clockNeed';

import type { PartProps } from './dayViewPart';
import Spoken from './Spoken';

/**
 * The time of day: hours and minutes, beside them smaller the seconds and AM or PM; stacked the hours above the
 * minutes and the rest below.
 *
 * @param props - See {@link PartProps}.
 * @param props.timeFont - The size of hours and minutes in px.
 * @param props.shown - What is shown.
 * @param props.input - The widget's settings and the widths of its texts.
 * @param props.stacked - Whether the hours stand above the minutes.
 * @returns The time.
 */
export default function ClockFace({ timeFont: font, shown, input, stacked }: PartProps): ReactElement {
    const { textWidths } = input;
    const now = useNow(shown.seconds ? 'second' : 'minute');
    const { at, zone } = now ?? { at: 0, zone: 'UTC' };
    const { time, seconds, period, periodFirst } = timeParts(at, zone, input);
    // Without a time every place stays where it is: „––:––“.
    const blank = !now;
    const aside = font * asideFont(shown);
    const halfOfDay = period && (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: aside, lineHeight: CLOCK_LINE, visibility: now ? undefined : 'hidden' }}
        >
            {period}
        </Typography>
    );
    const line = {
        display: 'flex',
        alignItems: 'baseline',
        columnGap: `${CLOCK_GAP * font}px`,
        whiteSpace: 'nowrap',
    };
    // The spaces keep the parts apart in the text; a flex row draws none of them.
    const asides = (
        <>
            {shown.seconds && (
                <>
                    {' '}
                    <Digits
                        text={seconds}
                        font={aside}
                        line={CLOCK_LINE}
                        textWidths={textWidths}
                        blank={blank}
                    />
                </>
            )}
            {!periodFirst && period && <> {halfOfDay}</>}
        </>
    );
    const first = periodFirst && <>{halfOfDay} </>;

    return (
        <>
            {now !== undefined && <Spoken>{spokenTime(now, input)}</Spoken>}
            <Box
                data-datetime-clock=""
                aria-hidden
                // Still loading: its room stays, nothing flashes up.
                style={{ visibility: now === undefined ? 'hidden' : undefined }}
                sx={{ ...TIME_TEXT, ...(stacked ? undefined : line) }}
            >
                {stacked ? (
                    <>
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                pb: `${CLOCK_STACKED.below * font}px`,
                            }}
                        >
                            {time.split(/\D+/).map((digits, index) => (
                                <Digits
                                    key={index}
                                    text={digits}
                                    font={font}
                                    line={CLOCK_STACKED.line}
                                    textWidths={textWidths}
                                    blank={blank}
                                />
                            ))}
                        </Box>
                        {(shown.seconds || period) && (
                            <Box sx={line}>
                                {first}
                                {asides}
                            </Box>
                        )}
                    </>
                ) : (
                    <>
                        {first}
                        <Digits
                            text={time}
                            font={font}
                            line={CLOCK_LINE}
                            textWidths={textWidths}
                            blank={blank}
                        />
                        {asides}
                    </>
                )}
            </Box>
        </>
    );
}
