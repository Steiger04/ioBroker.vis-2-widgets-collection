/**
 * A text in as many words as there is room for: „läuft seit 22:06“, where that is too wide „seit 22:06“, then „läuft“.
 *
 * @module widgets/families/house/shared/FittingText
 * @remarks
 * Nothing is measured: how wide each wording is, is reckoned from its characters ({@link textEms}), and the styles alone
 * choose by the room there is, so a picture that only exists in container units can use it. One wording stands there at
 * a time; the one of fewest words ends with an ellipsis where even that has no room.
 *
 * The text of the page is always the first wording: the others are drawn and neither read aloud nor found.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { ONE_LINE, textEms } from './textLines';

/** A text in wordings of ever fewer words, the full one first. */
export type Wordings = readonly [string, ...string[]];

/** So steep that a wording is there whole or not at all. */
const STEEP = 9999;

/**
 * The wordings that are worth having: each is narrower than the one before it.
 *
 * @param texts - The wordings, the full one first.
 * @returns They, each with its width (em).
 */
export function narrowing(texts: Wordings): readonly { readonly text: string; readonly ems: number }[] {
    const kept: { text: string; ems: number }[] = [];
    for (const text of texts) {
        const ems = Number(textEms(text).toFixed(2));
        if (!kept.length || ems < kept[kept.length - 1].ems) {
            kept.push({ text, ems });
        }
    }
    return kept;
}

/** Props of {@link FittingText}. */
export interface FittingTextProps {
    readonly texts: Wordings;
    /** The room there is, as a length of the styles: „100cqw“. */
    readonly room: string;
}

/**
 * The text.
 *
 * @param props - Component props, see {@link FittingTextProps}.
 * @param props.texts - Its wordings, the full one first.
 * @param props.room - The room there is.
 * @returns The text.
 */
export default function FittingText({ texts, room }: FittingTextProps): ReactElement {
    const wordings = narrowing(texts);
    return (
        <Box
            component="span"
            sx={{ display: 'flex' }}
        >
            {wordings.map(({ text, ems }, index) => {
                const isFull = index === 0;
                const isLast = index === wordings.length - 1;
                const bounds = [
                    room,
                    // As soon as it fits, and no longer once the one before it does.
                    ...(isLast ? [] : [`(${room} - ${ems}em) * ${STEEP}`]),
                    ...(isFull ? [] : [`(${wordings[index - 1].ems}em - ${room}) * ${STEEP}`]),
                ];
                return (
                    <Box
                        key={text}
                        component="span"
                        data-fitting={index}
                        {...(isFull ? {} : { 'aria-hidden': true, 'data-text': text })}
                        // Its widths change with what is said, so they are no rule of the style sheet.
                        style={{ maxWidth: `max(0px, min(${bounds.join(', ')}))` }}
                        sx={{ ...ONE_LINE, ...(isFull ? {} : { '&::before': { content: 'attr(data-text)' } }) }}
                    >
                        {isFull ? text : null}
                    </Box>
                );
            })}
        </Box>
    );
}
