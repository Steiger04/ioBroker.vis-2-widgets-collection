/**
 * Kontrasthinweise of the Theme Studio: the text pairs of the user's colours that read below AA
 * (ADR-0126 no. 3).
 *
 * @module ThemeConfigWizard/contrastHints
 * @remarks
 * A text pair is text primary or secondary on the Grundfläche or the Widget-Fläche. It is measured
 * as the canvas renders it, on the resolved theme: an unset text primary follows the effective
 * primary (`withPrimaryAsText`), an unset text secondary is the editor theme's or MUI's neutral, a
 * surface paints its Theme-Verlauf (every stop counts) or its colour, and the Widget-Fläche under
 * Glas is its tint at the glass opacity over pure black and pure white. All of it goes through the
 * Kontrastprüfung ({@link module:lib/theme/contrast}), never a calculation of its own.
 *
 * Only pairs with a colour of the user's are reported (a text, the primary a text follows, a
 * surface, or the Flächenmaterial of the Widget-Fläche) — not the editor theme alone. A pair with
 * a stored colour no colour calculation reads (a name, `var(…)`) claims nothing. The hints are
 * advisory: they never enter the validation, so they neither block saving nor count as problems.
 */

import type { Theme } from '@mui/material/styles';

import { AA_TEXT, contrastRatio, glassContrast, type Contrast } from '../lib/theme/contrast';
import { surfaceGradientOf, THEME_SURFACES, themeColorAt } from '../lib/theme/surfaceGradient';
import { surfaceMaterialOf } from '../lib/theme/surfaceMaterial';
import type { ThemeSurface, UserTheme } from '../lib/theme/themeTypes';
import { getNestedValue } from '../lib/theme/themeUtils';

/** The two text colours of a pair. */
type ThemeText = 'primary' | 'secondary';

/** One text pair that reads below AA. */
export interface ContrastShortfall {
    /** Path of the text field (`palette.text.primary` / `.secondary`). */
    textPath: string;
    /** Path of the surface field (`palette.background.default` / `.paper`). */
    surfacePath: string;
    /** The measured (weakest) ratio. */
    ratio: number;
    /** Measured under Glas, over the worse of black and white. */
    glass: boolean;
}

const TEXTS: readonly ThemeText[] = ['primary', 'secondary'];

/** Whether the Kontrastprüfung reads a colour at all (a probe against black). */
const readsAsText = (color: string): boolean => contrastRatio(color, '#000000').kind === 'ratio';
const readsAsSurface = (paint: string): boolean => contrastRatio('#000000', paint).kind === 'ratio';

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
        themeColorAt(theme, `palette.background.${surface}`) !== undefined ||
        (surface === 'paper' && theme.surfaceMaterial !== undefined)
    );
}

/**
 * The text pairs of the studio draft that read below 4.5:1 on the canvas.
 *
 * @param theme - The user theme (studio draft).
 * @param resolved - The resolved collection theme for `theme` (what the canvas renders).
 * @returns The shortfalls, text primary first, Grundfläche first.
 */
export function textContrastShortfalls(theme: UserTheme, resolved: Theme): ContrastShortfall[] {
    const glass = surfaceMaterialOf(resolved);
    const shortfalls: ContrastShortfall[] = [];
    for (const text of TEXTS) {
        const textPath = `palette.text.${text}`;
        const storedText = getNestedValue<unknown>(theme, textPath);
        if (typeof storedText === 'string' && !readsAsText(storedText)) {
            continue;
        }
        const color = resolved.palette.text[text];
        for (const surface of THEME_SURFACES) {
            const surfacePath = `palette.background.${surface}`;
            const storedSurface = themeColorAt(theme, surfacePath);
            if (!(ownText(theme, text) || ownSurface(theme, surface))) {
                continue;
            }
            if (storedSurface !== undefined && !readsAsSurface(storedSurface)) {
                continue;
            }
            // A surface as it paints: its Theme-Verlauf (it tints the glass too), else its colour.
            const paint = surfaceGradientOf(resolved, surface) ?? resolved.palette.background[surface];
            const underGlass = surface === 'paper' && glass !== undefined;
            const contrast: Contrast = underGlass
                ? glassContrast(color, paint, glass.opacity)
                : contrastRatio(color, paint);
            if (contrast.kind === 'ratio' && contrast.ratio < AA_TEXT) {
                shortfalls.push({ textPath, surfacePath, ratio: contrast.ratio, glass: underGlass });
            }
        }
    }
    return shortfalls;
}

/**
 * A ratio as a hint writes it: two decimals, never shown at or above the threshold it misses
 * (4.497 reads 4.49, not 4.50).
 *
 * @param ratio - A ratio below {@link AA_TEXT}.
 */
export const formatShortfall = (ratio: number): string =>
    (Math.min(Math.round(ratio * 100), AA_TEXT * 100 - 1) / 100).toFixed(2);
