/**
 * What a screen reader gets in place of a part that is drawn: the drawing itself is `aria-hidden`.
 *
 * @module DateTimeDayViewCollectionWidget/Spoken
 */
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

/**
 * Text over a part, read and not seen. It is as large as the part: who explores the page by touch finds it there.
 *
 * @param props - Component props.
 * @param props.children - The text.
 * @returns The text.
 */
export default function Spoken({ children }: { readonly children: ReactNode }): ReactElement {
    return <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 }}>{children}</Box>;
}
