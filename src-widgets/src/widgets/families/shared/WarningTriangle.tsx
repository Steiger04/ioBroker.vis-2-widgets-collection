/**
 * The warning triangle that goes with a tinted Meldung (ADR-0124 Nr. 4, Nachtrag 2026-12-05 „the tint
 * leaves, not the tone module“).
 *
 * @module widgets/families/shared/WarningTriangle
 * @remarks
 * The shape only: it has no colour of its own. The family gives it one — a sign colour of its own
 * tones on a free-standing triangle, `currentColor` inside a tinted surface
 * (`widgets/families/shared/tintedSurface`). The sizes come from the caller's plan.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

/** Props of {@link WarningTriangle}: its size and colour, its name, and the caller's `data-*` hooks. */
export interface WarningTriangleProps {
    /** The width in px. */
    readonly width: number;
    /** The height in px. */
    readonly height: number;
    /** The fill colour (the family's sign colour, or `currentColor` inside a tinted surface). */
    readonly color: string;
    /** Its accessible name; without one it is hidden from assistive technology. */
    readonly label?: string;
    readonly [data: `data-${string}`]: string | undefined;
}

/**
 * The triangle.
 *
 * @param props - See {@link WarningTriangleProps}.
 * @param props.width - The width.
 * @param props.height - The height.
 * @param props.color - The fill colour.
 * @param props.label - Its accessible name.
 * @returns The triangle.
 */
export default function WarningTriangle({ width, height, color, label, ...data }: WarningTriangleProps): ReactElement {
    return (
        <Box
            component="span"
            {...data}
            {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
            sx={{
                width,
                height,
                flex: 'none',
                bgcolor: color,
                clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
            }}
        />
    );
}
