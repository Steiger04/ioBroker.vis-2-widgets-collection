/**
 * Tones the family steps beyond the shared layer, where its parts lie on more than the shared layer counts (spec
 * „Theme und Farbe“, „Monatsblatt“; ADR-0124, ADR-0126).
 *
 * @module lib/datetime/familyTones
 * @remarks
 * - **The quiet tick:** the Neutralstufe's scale tick for what is there but not in play — a foreign or locked day of
 *   the Monatsblatt, the Jetzt-Marke at the edge of the Zeitraum's bar —, stepped until it holds 3:1 on every card as
 *   it paints and on a Mini-Dialog's paper (`lib/datetime/paintedCards`); where it holds there, it is the tick.
 * - **The line on its tint:** the Bedienakzent's line where it lies on its own tint — the chosen disc at the end of a
 *   band, the thumb of a switch that is on —, stepped until it holds 3:1 on the paper and on that tint; where it holds,
 *   it is the line.
 *
 * Pure, derived once per theme.
 */
import type { Theme } from '@mui/material/styles';

import { accentColors } from '../widgetFamily/accentColors';
import { MIN_GRAPHIC_CONTRAST, groundOf, oncePerTheme, readableOnAll } from '../widgetFamily/colorStepping';
import { neutralColors } from '../widgetFamily/neutralColors';
import { cardsAsPainted, dialogPaperOf } from './paintedCards';

/**
 * The quiet tick of a theme.
 *
 * @param theme - The resolved collection theme.
 * @returns The Neutralstufe's tick, holding 3:1 on every card as it paints and on a Mini-Dialog's paper.
 */
export const quietTick = oncePerTheme((theme: Theme): string => {
    const { opaque, glass } = cardsAsPainted(theme);
    return readableOnAll([...opaque, dialogPaperOf(theme), ...glass], neutralColors(theme).tick, MIN_GRAPHIC_CONTRAST);
});

/**
 * The Bedienakzent's line on its own tint.
 *
 * @param theme - The resolved collection theme.
 * @returns The line, holding 3:1 on the paper and on the tint of the Bedienakzent.
 */
export const accentLineOnTint = oncePerTheme((theme: Theme): string => {
    const { line, surface } = accentColors(theme);
    return readableOnAll([groundOf(theme).cards[0], surface], line, MIN_GRAPHIC_CONTRAST);
});
