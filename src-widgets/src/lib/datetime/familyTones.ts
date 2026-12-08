/**
 * The one tone the family steps beyond the shared layer (spec „Theme und Farbe“; ADR-0124 Nachtrag 2026-12-08,
 * ADR-0126).
 *
 * @module lib/datetime/familyTones
 * @remarks
 * The shared layer holds the Neutralstufe's tick 3:1 on every opaque card as it paints — the paper, its overlay in
 * dark mode, every stop of a Theme-Verlauf, a Mini-Dialog's paper (`groundOf` `painted`) —, but not on the glass
 * cards (ADR-0124 Nachtrag 2026-12-08, Umsetzung: the user's decision). The family's ticks are graphics a reading
 * relies on — the clock face's ticks, a foreign or locked day of the Monatsblatt, the Jetzt-Marke at the edge of the
 * Zeitraum's bar (spec „Theme und Farbe“: Striche at least 3:1 in every Vorlage, Glas among them) —, so under Glas the
 * family steps the shared tick on until it holds 3:1 on the glass cards at their worst too. Without Glas it is the
 * shared tick. Pure, derived once per theme.
 */
import type { Theme } from '@mui/material/styles';

import { MIN_GRAPHIC_CONTRAST, groundOf, oncePerTheme, readableOnAll } from '../widgetFamily/colorStepping';
import { neutralColors } from '../widgetFamily/neutralColors';

/**
 * The Neutralstufe's tick as the family draws it.
 *
 * @param theme - The resolved collection theme.
 * @returns The shared tick, under Glas stepped until it holds 3:1 on the glass cards as well.
 */
export const familyTick = oncePerTheme((theme: Theme): string => {
    // `textCards` adds the glass cards to the cards `painted` holds already.
    const { painted, textCards } = groundOf(theme);
    return readableOnAll(
        [...painted, ...textCards.map(({ surface }) => surface)],
        neutralColors(theme).tick,
        MIN_GRAPHIC_CONTRAST,
    );
});
