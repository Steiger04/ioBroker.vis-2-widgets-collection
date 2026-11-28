/**
 * The short line (Kurzzeile) of a list entry: the hint line of a Heizzone in short form (ADR-0123
 * Nachtrag 2026-11-28, ADR-0124 Nr. 2).
 *
 * @module lib/heating/ZoneLine
 * @remarks
 * What it says is the status rule's (`zoneStatus`, its `line`). Quiet in the Neutralstufe's label
 * colour; only a Meldung tones it — a Störung filled, a Hinweis tinted, both with the warning
 * triangle — in the colours of the tone module. The text ends with an ellipsis where it does not
 * fit. Its sizes come from the type that places it.
 */
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Box, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { neutralColors, toneColors } from './tones';
import type { ZoneHint } from './zoneStatus';

/** The sizes of the short line. */
export interface ZoneLineSizes {
    /** The font in px. */
    readonly font: number;
    /** The triangle in px. */
    readonly sign: number;
    /** Between triangle and text, in spacing units. */
    readonly gapUnits: number;
    /** The toned line's corner radius in px. */
    readonly radius: number;
    /** The toned line's inner padding, in spacing units. */
    readonly padXUnits: number;
    readonly padYUnits: number;
}

/**
 * The short line's height in px as it draws, for a type's plan: its text line, with a Meldung also the
 * triangle and the padding of its toned surface.
 *
 * @param sizes - Its sizes.
 * @param kind - A quiet line or a Meldung.
 * @param measures - The theme's measures: its spacing unit in px and its text line (a factor of the font).
 * @param measures.spacing - One spacing unit in px.
 * @param measures.textLine - The text's line height as a factor of its font.
 * @returns The height.
 */
export function zoneLineHeight(
    sizes: ZoneLineSizes,
    kind: 'line' | 'message',
    measures: { readonly spacing: number; readonly textLine: number },
): number {
    const line = sizes.font * measures.textLine;
    return kind === 'line' ? line : Math.max(line, sizes.sign) + 2 * sizes.padYUnits * measures.spacing;
}

/** Props of {@link ZoneLine}. */
export interface ZoneLineProps {
    /** Its text and Meldung. */
    line: ZoneHint;
    /** Its sizes. */
    sizes: ZoneLineSizes;
}

/**
 * The short line.
 *
 * @param props - Component props.
 * @param props.line - Its text and Meldung.
 * @param props.sizes - Its sizes.
 * @returns The line.
 */
export default function ZoneLine({ line, sizes }: ZoneLineProps): ReactElement {
    const theme = useTheme();
    const colors = line.message ? toneColors(theme, line.message) : undefined;

    return (
        <Box
            data-heating-line=""
            data-tone={line.message}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: sizes.gapUnits,
                minWidth: 0,
                maxWidth: '100%',
                width: 'fit-content',
                boxSizing: 'border-box',
                fontSize: sizes.font,
                fontWeight: colors ? 600 : 400,
                color: colors ? colors.text : neutralColors(theme).label,
                ...(colors
                    ? {
                          bgcolor: colors.surface,
                          borderRadius: `${sizes.radius}px`,
                          px: sizes.padXUnits,
                          py: sizes.padYUnits,
                      }
                    : {}),
            }}
        >
            {colors?.mark === 'triangle' ? (
                <WarningAmberRounded
                    aria-hidden
                    data-heating-line-sign=""
                    sx={{ fontSize: sizes.sign, flex: 'none', color: 'inherit' }}
                />
            ) : null}
            <Box
                component="span"
                sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
                {line.text}
            </Box>
        </Box>
    );
}
