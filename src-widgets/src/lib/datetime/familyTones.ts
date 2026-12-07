/**
 * Tones the family steps beyond the shared layer, where its parts lie on more than the shared layer counts (spec
 * „Theme und Farbe“, „Monatsblatt“; ADR-0124, ADR-0126).
 *
 * @module lib/datetime/familyTones
 * @remarks
 * - **The quiet tick:** the Neutralstufe's scale tick for what is there but not in play — a foreign or locked day of
 *   the Monatsblatt, the Jetzt-Marke at the edge of the Zeitraum's bar —, stepped until it holds 3:1 on every card as
 *   it paints and on a Mini-Dialog's paper (`lib/datetime/paintedCards`); where it holds there, it is the tick.
 *
 * Pure, derived once per theme.
 */
import type { Theme } from '@mui/material/styles';

import { MIN_GRAPHIC_CONTRAST, oncePerTheme, readableOnAll } from '../widgetFamily/colorStepping';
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
