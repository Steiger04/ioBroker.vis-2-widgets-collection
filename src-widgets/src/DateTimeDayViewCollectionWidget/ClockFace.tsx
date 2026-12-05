/**
 * The time of day in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/ClockFace
 * @remarks
 * Every digit has a Ziffernplatz, as wide as the widest digit of the font: nothing moves when the time
 * does. Weight and font are inherited, so the font attributes of the widget, which the collection theme
 * lays on every `Typography`, hold here as well.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';
import { CLOCK_GAP, CLOCK_LINE, CLOCK_STACKED, CLOCK_TEXT, asideFont, clockParts } from './clockNeed';

import type { DayViewTextWidths, PartProps } from './dayViewPart';

/** Props of {@link Digits}. */
interface DigitsProps {
    readonly text: string;
    /** The size in px. */
    readonly font: number;
    /** The height of the line in em. */
    readonly line?: number;
    readonly textWidths: DayViewTextWidths;
}

/**
 * Digits, each in its Ziffernplatz.
 *
 * @param props - Component props.
 * @param props.text - The digits and what stands between them.
 * @param props.font - The size in px.
 * @param props.line - The height of the line in em.
 * @param props.textWidths - The measured widths.
 * @returns The digits.
 */
function Digits({ text, font, line = CLOCK_LINE, textWidths }: DigitsProps): ReactElement {
    const { digit, digitLeft, digitRight } = textWidths;
    return (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: font, lineHeight: line, pl: `${digitLeft}em`, pr: `${digitRight}em` }}
        >
            {[...text].map((character, index) =>
                /[\d–]/.test(character) ? (
                    <span
                        key={index}
                        data-datetime-digit=""
                        style={{ display: 'inline-block', width: `${digit}em`, textAlign: 'center' }}
                    >
                        {character}
                    </span>
                ) : (
                    character
                ),
            )}
        </Typography>
    );
}

/** Read, not seen. */
const SPOKEN = {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
} as const;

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
    const { data, lang, textWidths } = input;
    const now = useNow(shown.seconds ? 'second' : 'minute');
    const { at, zone } = now ?? { at: 0, zone: 'UTC' };
    const { time, seconds, period, periodFirst } = clockParts(at, zone, input);
    // Without a time every place stays where it is: „––:––“.
    const written = (digits: string): string => (now ? digits : digits.replace(/\d/g, '–'));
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
    // The spaces keep the parts apart where the text is read; a flex row draws none of them.
    const asides = (
        <>
            {shown.seconds && (
                <>
                    {' '}
                    <Digits
                        text={written(seconds)}
                        font={aside}
                        textWidths={textWidths}
                    />
                </>
            )}
            {!periodFirst && period && <> {halfOfDay}</>}
        </>
    );
    const first = periodFirst && <>{halfOfDay} </>;

    return (
        <Box
            data-datetime-clock=""
            // Still loading: its room stays, nothing flashes up.
            style={{ visibility: now === undefined ? 'hidden' : undefined }}
            sx={{ ...CLOCK_TEXT, ...(stacked ? { position: 'relative' } : line) }}
        >
            {stacked ? (
                <>
                    <Box
                        component="span"
                        sx={SPOKEN}
                    >
                        {written(formatTimeOfDay(at, { lang, zone, hours: data.stundenformat }))}
                    </Box>
                    <Box aria-hidden>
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
                                    text={written(digits)}
                                    font={font}
                                    line={CLOCK_STACKED.line}
                                    textWidths={textWidths}
                                />
                            ))}
                        </Box>
                        {(shown.seconds || period) && (
                            <Box sx={line}>
                                {first}
                                {asides}
                            </Box>
                        )}
                    </Box>
                </>
            ) : (
                <>
                    {first}
                    <Digits
                        text={written(time)}
                        font={font}
                        textWidths={textWidths}
                    />
                    {asides}
                </>
            )}
        </Box>
    );
}
