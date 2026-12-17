/**
 * The Hinweiszeile of the widget families (ADR-0123 Nr. 2, Nachtrag 2026-11-29 K2; ADR-0124 Nr. 2).
 *
 * @module widgets/families/shared/HintLine
 * @remarks
 * One line for every type that has one: the Raumthermostat's, a list entry's short line, a count tile's
 * bottom line. What it says is the type's (the heating's: its status rule). Quiet in the Neutralstufe's
 * label colour (ADR-0124 Nachtrag 2); only a Meldung tones it — a Störung filled, a Hinweis tinted,
 * both with the warning triangle — in the colours of the tone module, whose surface and text keep at
 * least 4.5:1 for any theme colour. The triangle is the outlined warning icon on purpose, not the
 * filled sign of chip and Statuspunkt (ADR-0123 Nachtrag 2026-11-29). The text ends with an ellipsis
 * where it does not fit. Its sizes come from the plan of the type that places it, which counts its
 * height with {@link hintLineHeight}.
 */
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { useNeutralColors } from './neutralSurface';
import { useToneColors } from './toneSurface';
import type { Tone } from './tones';

/** What a Hinweiszeile says. */
export interface Hint {
    readonly text: string;
    /** The Meldung it reports; none for a quiet line. */
    readonly message?: Extract<Tone, 'störung' | 'hinweis'>;
}

/** The sizes of the Hinweiszeile. */
export interface HintLineSizes {
    /** The font in px. */
    readonly font: number;
    /** The triangle in px. */
    readonly sign: number;
    /** Between triangle and text, in spacing units. */
    readonly gapUnits: number;
    /** The toned line's inner padding, in spacing units. */
    readonly padXUnits: number;
    readonly padYUnits: number;
    /** The toned line's corner radius in px. */
    readonly radius: number;
}

/**
 * The Hinweiszeile's design measures, for every type that places one: the line beside an arrangement
 * (`line`, the Raumthermostat's and Boost und Urlaub's) and the smaller one in a tile's footer (`tile`).
 * A type's plan scales them.
 */
export const HINT_LINE_DESIGN = {
    line: { font: 13, sign: 16, gapUnits: 0.75, padXUnits: 1.25, padYUnits: 0.5, radius: 10 },
    tile: { font: 12, sign: 14, gapUnits: 0.75, padXUnits: 0.75, padYUnits: 0.25, radius: 10 },
} as const satisfies Record<'line' | 'tile', HintLineSizes>;

/** What a Hinweiszeile is for a type's plan: no line, a quiet line or a Meldung (toned and padded). */
export type HintKind = 'none' | 'line' | 'message';

/**
 * The Hinweiszeile's height in px as it draws, for a type's plan: its text line, with a Meldung also
 * the triangle and the padding of its toned surface.
 *
 * @param sizes - Its sizes.
 * @param kind - No line, a quiet line or a Meldung.
 * @param measures - The theme's measures: its spacing unit in px and its text line (a factor of the font).
 * @param measures.spacing - One spacing unit in px.
 * @param measures.textLine - The text's line height as a factor of its font.
 * @returns The height; 0 without a line.
 */
export function hintLineHeight(
    sizes: HintLineSizes,
    kind: HintKind,
    measures: { readonly spacing: number; readonly textLine: number },
): number {
    if (kind === 'none') {
        return 0;
    }
    const line = sizes.font * measures.textLine;
    return kind === 'line' ? line : Math.max(line, sizes.sign) + 2 * sizes.padYUnits * measures.spacing;
}

/** Props of {@link HintLine}. */
export interface HintLineProps {
    /** Its text and Meldung. */
    hint: Hint;
    /** Its sizes, from the plan. */
    sizes: HintLineSizes;
    /** Centred across the width (Voll) or at the start in its own width (Einfach, entry, tile). */
    align?: 'center' | 'start';
}

/**
 * The Hinweiszeile.
 *
 * @param props - Component props.
 * @param props.hint - Its text and Meldung.
 * @param props.sizes - Its sizes.
 * @param props.align - Where it stands.
 * @returns The line.
 */
export default function HintLine({ hint, sizes, align = 'center' }: HintLineProps): ReactElement {
    // On an entry card the toned line is mixed over the card's surface, not against the paper.
    const colors = useToneColors(hint.message);
    const quiet = useNeutralColors();
    const surface = useCardSurface();

    return (
        <Box
            data-heating-hint=""
            data-tone={hint.message}
            sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: align === 'center' ? 'center' : 'flex-start',
                gap: sizes.gapUnits,
                minWidth: 0,
                maxWidth: '100%',
                width: align === 'center' ? '100%' : 'fit-content',
                boxSizing: 'border-box',
                fontSize: sizes.font,
                fontWeight: colors ? 600 : 400,
                color: colors ? colors.text : (surface?.text ?? quiet.label),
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
                    data-heating-hint-sign=""
                    sx={{ fontSize: sizes.sign, flex: 'none', color: 'inherit' }}
                />
            ) : null}
            <Box
                component="span"
                sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
                {hint.text}
            </Box>
        </Box>
    );
}
