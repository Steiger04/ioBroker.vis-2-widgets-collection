/**
 * The colour of the clock face's ticks: the Neutralstufe's scale tick, holding 3:1 on every card as it paints.
 *
 * @module DateTimeDayRingCollectionWidget/dialTick
 * @remarks
 * The Neutralstufe steps its tick against the card as the family counts it: the paper and, in dark mode, the paper
 * under MUI's strongest overlay (`lib/widgetFamily/neutralColors`). The ticks of the face are graphics a reading of
 * the clock relies on (spec „Theme und Farbe“: Striche at least 3:1 in every Vorlage, Glas among them), so they keep
 * 3:1 on every card as it paints as well — each stop of a Theme-Verlauf, under Glas the inner tint over the glass in
 * front of black and of white — as the line of the Tageskurve does (`lib/datetime/sunColors`, ADR-0124 Nachtrag
 * 2026-12-04 no. 3). Where the tick holds there, it is the tick. Pure.
 */
import type { Theme } from '@mui/material/styles';

import { cardsAsPainted } from '../lib/datetime/paintedCards';
import { MIN_GRAPHIC_CONTRAST, oncePerTheme, readableOnAll } from '../lib/widgetFamily/colorStepping';
import { neutralColors } from '../lib/widgetFamily/neutralColors';

/**
 * The colour of the ticks.
 *
 * @param theme - The resolved collection theme.
 * @returns The Neutralstufe's tick, stepped until it holds 3:1 on every card as it paints.
 */
export const dialTick = oncePerTheme((theme: Theme): string => {
    const { opaque, glass } = cardsAsPainted(theme);
    return readableOnAll([...opaque, ...glass], neutralColors(theme).tick, MIN_GRAPHIC_CONTRAST);
});
