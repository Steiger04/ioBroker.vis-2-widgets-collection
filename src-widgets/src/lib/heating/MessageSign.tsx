/**
 * The warning triangle of a Meldung, as the heating family draws it in the Kartenkopf's chip, on a
 * zone button, in a zone row and on the compact entry card (ADR-0124 Nr. 4).
 *
 * @module lib/heating/MessageSign
 * @remarks
 * One shape and one colour rule for every place that draws the triangle on its own: a Störung fills
 * it in its opaque surface colour, a Hinweis tints it in its sign colour ({@link messageSignColor}).
 * Inside a chip it takes the chip's text colour (`currentColor`). The sizes come from the caller's
 * plan; the size-stage module's tile sign keeps its own (ADR-0122 Nachtrag K1).
 */
import { Box, type Theme } from '@mui/material';
import type { ReactElement } from 'react';

import { type RaisedLevelName } from '../widgetFamily/neutralColors';
import { toneColors } from './tones';
import type { ZoneMessage } from './zoneStatus';

/**
 * The colour of a free-standing triangle: a Störung filled, a Hinweis tinted.
 *
 * @param theme - The resolved collection theme.
 * @param message - The Meldung.
 * @param on - The level of the Erhöhte Fläche the triangle lies on (a zone button, a compact entry
 * card); none on the widget's card. A Hinweis's sign colour is then stepped against that level.
 * @returns The opaque colour.
 */
export function messageSignColor(theme: Theme, message: ZoneMessage, on?: RaisedLevelName): string {
    const colors = toneColors(theme, message, on);
    return message === 'störung' ? colors.surface : colors.text;
}

/** Props of {@link MessageSign}: its size and colour, its name, and the caller's `data-*` hooks. */
export interface MessageSignProps {
    /** The width in px. */
    readonly width: number;
    /** The height in px. */
    readonly height: number;
    /** The fill colour ({@link messageSignColor}, or `currentColor` inside a chip). */
    readonly color: string;
    /** Its accessible name; without one it is hidden from assistive technology. */
    readonly label?: string;
    readonly [data: `data-${string}`]: string | undefined;
}

/**
 * The triangle.
 *
 * @param props - See {@link MessageSignProps}.
 * @param props.width - The width.
 * @param props.height - The height.
 * @param props.color - The fill colour.
 * @param props.label - Its accessible name.
 * @returns The triangle.
 */
export default function MessageSign({ width, height, color, label, ...data }: MessageSignProps): ReactElement {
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
