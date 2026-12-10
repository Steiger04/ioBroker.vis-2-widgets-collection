/**
 * Running digits in Ziffernplätze, for every clock of the date-and-time family.
 *
 * @module lib/datetime/Digits
 * @remarks
 * Every digit has a Ziffernplatz, as wide as the widest digit of the font: nothing moves when the time
 * does. The widths are measured ({@link module:lib/datetime/timeAndDate.timeTexts}); weight and font are
 * inherited, so the font attributes of the widget, which the collection theme lays on every `Typography`,
 * hold here as well.
 */
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import type { TextWidths } from '../widgetFamily/stageChoice';
import type { TimeText } from './timeAndDate';

/** Props of {@link Digits}. */
export interface DigitsProps {
    /** The digits and what stands between them. */
    readonly text: string;
    /** The size in px. */
    readonly font: number;
    /** The height of the line in em. */
    readonly line: number;
    /** The measured widths of a Ziffernplatz and of how far digits reach out of theirs. */
    readonly textWidths: TextWidths<Extract<TimeText, 'digit' | 'digitLeft' | 'digitRight'>>;
    /** Without a time: every digit a dash in its place, „––:––“. */
    readonly blank?: boolean;
}

/**
 * Digits, each in its Ziffernplatz.
 *
 * @param props - See {@link DigitsProps}.
 * @param props.text - The digits and what stands between them.
 * @param props.font - The size in px.
 * @param props.line - The height of the line in em.
 * @param props.textWidths - The measured widths.
 * @param props.blank - Whether there is no time.
 * @returns The digits.
 */
export default function Digits({ text, font, line, textWidths, blank }: DigitsProps): ReactElement {
    const { digit, digitLeft, digitRight } = textWidths;
    return (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: font, lineHeight: line, pl: `${digitLeft}em`, pr: `${digitRight}em` }}
        >
            {[...(blank ? text.replace(/\d/g, '–') : text)].map((character, index) =>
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
