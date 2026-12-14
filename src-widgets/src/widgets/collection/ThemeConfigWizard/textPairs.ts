/**
 * The text pairs of a resolved theme — text primary and secondary on the Grundfläche and the
 * Widget-Fläche — measured as the canvas paints them (ADR-0126 no. 3, 6).
 *
 * @module widgets/collection/ThemeConfigWizard/textPairs
 * @remarks
 * The one measurement of the text pairs: the AA gate over the Vorlagen and the studio's
 * Kontrasthinweise both call {@link textPairs}, so the choice glass or opaque stands here alone.
 * A surface is measured as it paints: its Theme-Verlauf at every stop, else its colour; the
 * Widget-Fläche under Glas as its tint at the effective glass opacity over pure black and pure
 * white, both darkened under dark glass (the Grundfläche never paints glass). Each pair carries the
 * minimum it must hold: 4.5:1, on glass 3:1 (ADR-0126 addendum 2026-12-01). The texts are the resolved ones — an unset text
 * primary follows the effective primary, an unset text secondary is the host's or MUI's neutral.
 * Every ratio comes from the Kontrastprüfung ({@link module:core/theme/contrast}).
 */

import type { Theme } from '@mui/material/styles';

import { AA_TEXT, TEXT_ON_GLASS, contrastRatio, glassContrast, type Contrast } from '@/core/theme/contrast';
import { surfacePaintOf, THEME_SURFACES } from '@/core/theme/surfaceGradient';
import { surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import type { ThemeSurface } from '@/core/theme/themeTypes';

/** The two text colours of a pair. */
export type ThemeText = 'primary' | 'secondary';

/** The texts of the pairs, text primary first. */
export const THEME_TEXTS: readonly ThemeText[] = ['primary', 'secondary'];

/** One text pair of a resolved theme with what the Kontrastprüfung found. */
export interface TextPair {
    /** The text colour: `palette.text.primary` / `.secondary`. */
    text: ThemeText;
    /** The surface it stands on: the Grundfläche (`default`) or the Widget-Fläche (`paper`). */
    surface: ThemeSurface;
    /** Measured under Glas, over the worse of black and white. */
    glass: boolean;
    /** The weakest ratio, or the value no colour calculation reads. */
    contrast: Contrast;
    /** The ratio the pair must hold: {@link AA_TEXT}, on glass {@link TEXT_ON_GLASS}. */
    minimum: number;
}

/**
 * The text pairs of a resolved theme, each measured as the canvas paints it.
 *
 * @param theme - The resolved collection theme ({@link module:core/theme/resolveCollectionTheme}).
 * @returns The four pairs, text primary first, Grundfläche first.
 */
export function textPairs(theme: Theme): TextPair[] {
    const glass = surfaceMaterialOf(theme);
    return THEME_TEXTS.flatMap(text =>
        THEME_SURFACES.map(surface => {
            const color = theme.palette.text[text];
            const paint = surfacePaintOf(theme, surface);
            const underGlass = surface === 'paper' && glass !== undefined;
            return {
                text,
                surface,
                glass: underGlass,
                contrast: underGlass
                    ? glassContrast(color, paint, glass.opacity, glass.brightness)
                    : contrastRatio(color, paint),
                minimum: underGlass ? TEXT_ON_GLASS : AA_TEXT,
            };
        }),
    );
}
