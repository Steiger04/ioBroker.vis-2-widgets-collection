/**
 * Kontrasthinweise of the Theme Studio: the text pairs of the user's colours that read below AA
 * (ADR-0126 no. 3, 6).
 *
 * @module widgets/collection/ThemeConfigWizard/contrastHints
 * @remarks
 * The pairs and their measurement come from the theme layer ({@link textPairs}) — the same the AA
 * gate over the Vorlagen checks: text primary or secondary on the Grundfläche or the Widget-Fläche of
 * the resolved theme, the surface as it paints (Theme-Verlauf at every stop, the Widget-Fläche under
 * Glas over pure black and pure white). The hints only filter them.
 *
 * Only pairs with a colour of the user's are reported (a text, the primary a text follows, a
 * surface, or the Flächenmaterial of the Widget-Fläche) — not the editor theme alone. A pair whose
 * stored text or surface the Kontrastprüfung does not measure ({@link isMeasurable}: a name,
 * `var(…)`, `transparent`, a translucent surface) claims nothing — the canvas would paint something
 * else in its place. The hints are advisory: they never enter the validation, so they neither block
 * saving nor count as problems.
 */

import type { Theme } from '@mui/material/styles';

import { isMeasurable } from '@/core/theme/contrast';
import { palettePathOf, themeColorAt } from '@/core/theme/surfaceGradient';
import { textPairs, type ThemeText } from './textPairs';
import type { ThemeSurface, UserTheme } from '@/core/theme/themeTypes';
import { getNestedValue } from '@/core/theme/themeUtils';

/** One text pair that reads below its minimum (4.5:1, on glass 3:1). */
export interface ContrastShortfall {
    /** Path of the text field (`palette.text.primary` / `.secondary`). */
    textPath: string;
    /** Path of the surface field (`palette.background.default` / `.paper`). */
    surfacePath: string;
    /** The measured (weakest) ratio. */
    ratio: number;
    /** Measured under Glas, over the worse of black and white. */
    glass: boolean;
    /** The ratio the pair must hold. */
    minimum: number;
}

/** Whether the user chose the text of a pair: the text itself, or the primary a text primary follows. */
function ownText(theme: UserTheme, text: ThemeText): boolean {
    return (
        getNestedValue<unknown>(theme, `palette.text.${text}`) !== undefined ||
        (text === 'primary' && getNestedValue<unknown>(theme, 'palette.primary.main') !== undefined)
    );
}

/** Whether the user chose the surface of a pair: its colour or Theme-Verlauf, for the paper its material. */
function ownSurface(theme: UserTheme, surface: ThemeSurface): boolean {
    return (
        themeColorAt(theme, palettePathOf(surface)) !== undefined ||
        (surface === 'paper' && theme.surfaceMaterial !== undefined)
    );
}

/**
 * Whether the Kontrastprüfung measures what the user stored for a pair: a pair with an unmeasurable
 * stored text or surface claims nothing.
 */
function storedMeasurable(theme: UserTheme, text: ThemeText, surface: ThemeSurface): boolean {
    const storedText = getNestedValue<unknown>(theme, `palette.text.${text}`);
    const storedSurface = themeColorAt(theme, palettePathOf(surface));
    return (
        (typeof storedText !== 'string' || isMeasurable(storedText, 'foreground')) &&
        (storedSurface === undefined || isMeasurable(storedSurface, 'surface'))
    );
}

/**
 * The text pairs of the studio draft that read below their minimum on the canvas: 4.5:1, on glass 3:1
 * (ADR-0126 addendum 2026-12-01).
 *
 * @param theme - The user theme (studio draft).
 * @param resolved - The resolved collection theme for `theme` (what the canvas renders).
 * @returns The shortfalls, text primary first, Grundfläche first.
 */
export function textContrastShortfalls(theme: UserTheme, resolved: Theme): ContrastShortfall[] {
    return textPairs(resolved).flatMap(({ text, surface, glass, contrast, minimum }) =>
        (ownText(theme, text) || ownSurface(theme, surface)) &&
        storedMeasurable(theme, text, surface) &&
        contrast.kind === 'ratio' &&
        contrast.ratio < minimum
            ? [
                  {
                      textPath: `palette.text.${text}`,
                      surfacePath: palettePathOf(surface),
                      ratio: contrast.ratio,
                      glass,
                      minimum,
                  },
              ]
            : [],
    );
}

/**
 * A ratio as a hint writes it: two decimals, never shown at or above the threshold it misses
 * (4.497 reads 4.49, not 4.50).
 *
 * @param ratio - A ratio below its minimum.
 * @param minimum - The minimum it misses.
 */
export const formatShortfall = (ratio: number, minimum: number): string =>
    (Math.min(Math.round(ratio * 100), minimum * 100 - 1) / 100).toFixed(2);
