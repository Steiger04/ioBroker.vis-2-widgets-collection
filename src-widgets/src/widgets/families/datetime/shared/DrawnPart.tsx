/**
 * A part of a widget of the date-and-time family that is drawn for the eye, and what a screen reader reads in its
 * place.
 *
 * @module widgets/families/datetime/shared/DrawnPart
 * @remarks
 * The drawing is `aria-hidden`; its text lies over it, unseen and as large as the part, so who explores the page by
 * touch finds it there. The part's box is positioned for that (`position: relative`, as every part in its
 * arrangement). With the rule for missing values ({@link module:widgets/families/shared/missing}):
 * - loading: the room stays, empty and silent, so nothing flashes up;
 * - missing: empty and silent as well, unless the part has a word for it; then its drawing shows its own sign
 *   („––:––“, „–“) and the word is read;
 * - there: drawn and read.
 *
 * Nothing is ever read by itself when it changes (no `aria-live`): a clock would speak every minute.
 */
import { Box, type BoxProps } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import type { Reported } from '@/widgets/families/shared/missing';

/** What a part gives to be drawn and read; the rest goes to the box of the drawing. */
export type DrawnPartProps<T> = Omit<BoxProps, 'children'> & {
    /** The value the part shows. */
    readonly value: Reported<T>;
    /** What is read in place of the drawing; nothing (`undefined`, `false`) while there is nothing to read. */
    readonly spoken: (value: T) => ReactNode;
    /** What is read where the value is missing; without it the room stays empty and silent then. */
    readonly missing?: string;
    /** The drawing. */
    readonly children: ReactNode;
};

/**
 * Draws a part and lays its text over it.
 *
 * @param props - See {@link DrawnPartProps}.
 * @param props.value - The value the part shows.
 * @param props.spoken - What is read in place of the drawing.
 * @param props.missing - What is read where the value is missing.
 * @param props.children - The drawing.
 * @param props.style - The style of the drawing; it is hidden while its room stays empty.
 * @returns The part.
 */
export default function DrawnPart<T>({
    value,
    spoken,
    missing,
    children,
    style,
    ...drawing
}: DrawnPartProps<T>): ReactElement {
    const isEmpty = value === undefined || (value === null && missing === undefined);
    const said = value === null ? missing : value !== undefined && spoken(value);

    return (
        <>
            {said !== undefined && said !== null && said !== false && (
                <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 }}>{said}</Box>
            )}
            <Box
                {...drawing}
                aria-hidden
                style={{ visibility: isEmpty ? 'hidden' : undefined, ...style }}
            >
                {children}
            </Box>
        </>
    );
}
