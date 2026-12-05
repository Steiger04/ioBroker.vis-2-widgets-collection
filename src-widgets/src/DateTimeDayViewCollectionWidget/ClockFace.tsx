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
import { CLOCK_ASIDE, CLOCK_LINE, CLOCK_TEXT, clockFont, clockParts } from './clockNeed';

import type { DayViewTextWidths, PartProps } from './dayViewPart';

/** Props of {@link Digits}. */
interface DigitsProps {
    readonly text: string;
    /** The size in px. */
    readonly font: number;
    readonly textWidths: DayViewTextWidths;
}

/**
 * Digits, each in its Ziffernplatz.
 *
 * @param props - Component props.
 * @param props.text - The digits and what stands between them.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths.
 * @returns The digits.
 */
function Digits({ text, font, textWidths }: DigitsProps): ReactElement {
    const { digit, digitLeft, digitRight } = textWidths;
    return (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: font, lineHeight: CLOCK_LINE, pl: `${digitLeft}em`, pr: `${digitRight}em` }}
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

/**
 * The time of day: hours and minutes, beside them smaller the seconds and AM or PM.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings and the widths of its texts.
 * @returns The time.
 */
export default function ClockFace({ scale, input }: PartProps): ReactElement {
    const now = useNow(input.data.sekundenZeigen === true ? 'second' : 'minute');
    const { time, seconds, period, periodFirst } = clockParts(now?.at ?? 0, now?.zone ?? 'UTC', input);
    // Without a time every place stays where it is: „––:––“.
    const written = (digits: string): string => (now ? digits : digits.replace(/\d/g, '–'));
    const font = clockFont(scale);
    const aside = font * CLOCK_ASIDE.font;
    const halfOfDay = period && (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: aside, lineHeight: CLOCK_LINE, visibility: now ? undefined : 'hidden' }}
        >
            {period}
        </Typography>
    );

    // The spaces keep the parts apart where the text is read; a flex row draws none of them.
    return (
        <Box
            data-datetime-clock=""
            // Still loading: its room stays, nothing flashes up.
            style={{ visibility: now === undefined ? 'hidden' : undefined }}
            sx={{
                ...CLOCK_TEXT,
                display: 'flex',
                alignItems: 'baseline',
                columnGap: `${CLOCK_ASIDE.gap * font}px`,
                whiteSpace: 'nowrap',
            }}
        >
            {periodFirst && <>{halfOfDay} </>}
            <Digits
                text={written(time)}
                font={font}
                textWidths={input.textWidths}
            />
            {seconds && (
                <>
                    {' '}
                    <Digits
                        text={written(seconds)}
                        font={aside}
                        textWidths={input.textWidths}
                    />
                </>
            )}
            {!periodFirst && period && <> {halfOfDay}</>}
        </Box>
    );
}
