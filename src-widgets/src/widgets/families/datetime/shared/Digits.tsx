/**
 * Running digits in Ziffernplätze, for every clock of the date-and-time family.
 *
 * @module widgets/families/datetime/shared/Digits
 * @remarks
 * Every digit has a Ziffernplatz, as wide as the widest digit of the font: nothing moves when the time
 * does. The widths are measured ({@link module:widgets/families/datetime/shared/timeAndDate.timeTexts}); weight and font are
 * inherited, so the font attributes of the widget, which the collection theme lays on every `Typography`,
 * hold here as well.
 *
 * A colon between two digits stands at their middle: fonts set it on the line, as between words. How far it rises is
 * measured, too. Raised, it keeps its width, so no plan knows of it. The colon of a running clock may blink
 * ({@link module:widgets/families/datetime/shared/blink}).
 */
import { Typography } from '@mui/material';
import { Fragment, type ReactElement, type ReactNode, type Ref } from 'react';

import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { useBlink, type BlinkTempo } from './blink';
import type { DigitsText } from './timeAndDate';

/** Props of {@link Digits}. */
export interface DigitsProps {
    /** The digits and what stands between them. */
    readonly text: string;
    /** The size in px. */
    readonly font: number;
    /** The height of the line in em. */
    readonly line: number;
    /** The measured widths of a Ziffernplatz and of how far digits reach out of theirs, and how far a colon rises. */
    readonly textWidths: TextWidths<DigitsText>;
    /** Whether the line may break at a blank, where its surroundings let it: never within a word or a number. */
    readonly wrapped?: boolean;
    /** Without a time: every digit a dash in its place, „––:––“. */
    readonly blank?: boolean;
    /** How fast the colon blinks; left out, it stands still, as it does without a time. */
    readonly blink?: BlinkTempo;
}

/** Props of {@link Colon}. */
export interface ColonProps {
    /** How far it rises, in em. */
    readonly rise: number;
    /** Its element, for who lets it blink. */
    readonly ref?: Ref<HTMLElement>;
}

/**
 * A colon at the middle of the digits, for whoever draws hours and minutes apart.
 *
 * @param props - See {@link ColonProps}.
 * @param props.rise - How far it rises, in em.
 * @param props.ref - Its element.
 * @returns The colon.
 */
export const Colon = ({ rise, ref }: ColonProps): ReactElement => (
    <span
        ref={ref}
        data-datetime-colon=""
        style={{ position: 'relative', top: `${-rise}em` }}
    >
        :
    </span>
);

/** A colon that blinks. */
const BlinkingColon = ({ rise, tempo }: Pick<ColonProps, 'rise'> & { readonly tempo: BlinkTempo }): ReactElement => (
    <Colon
        rise={rise}
        ref={useBlink(tempo)}
    />
);

/** Whether a character stands in a Ziffernplatz. */
const isDigit = (character: string | undefined): boolean => character !== undefined && /[\d–]/.test(character);

/**
 * Digits, each in its Ziffernplatz.
 *
 * @param props - See {@link DigitsProps}.
 * @param props.text - The digits and what stands between them.
 * @param props.font - The size in px.
 * @param props.line - The height of the line in em.
 * @param props.textWidths - The measured widths.
 * @param props.wrapped - Whether the line may break at a blank.
 * @param props.blank - Whether there is no time.
 * @param props.blink - How fast the colon blinks.
 * @returns The digits.
 */
export default function Digits({ text, font, line, textWidths, wrapped, blank, blink }: DigitsProps): ReactElement {
    const { digit, digitLeft, digitRight, colonRise } = textWidths;
    const places = (part: string): ReactNode[] =>
        [...part].map((character, index, all) =>
            isDigit(character) ? (
                <span
                    key={index}
                    data-datetime-digit=""
                    style={{ display: 'inline-block', width: `${digit}em`, textAlign: 'center' }}
                >
                    {character}
                </span>
            ) : character === ':' && isDigit(all[index - 1]) && isDigit(all[index + 1]) ? (
                blink && !blank ? (
                    <BlinkingColon
                        key={index}
                        rise={colonRise}
                        tempo={blink}
                    />
                ) : (
                    <Colon
                        key={index}
                        rise={colonRise}
                    />
                )
            ) : (
                character
            ),
        );
    const shown = blank ? text.replace(/\d/g, '–') : text;
    return (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: font, lineHeight: line, pl: `${digitLeft}em`, pr: `${digitRight}em` }}
        >
            {wrapped
                ? shown.split(' ').map((word, index) => (
                      <Fragment key={index}>
                          {index > 0 && ' '}
                          <span style={{ whiteSpace: 'nowrap' }}>{places(word)}</span>
                      </Fragment>
                  ))
                : places(shown)}
        </Typography>
    );
}
