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

import { readGradient } from '../lib/helper/gradientReading';
import { surfacePaintOf } from '../lib/theme/surfaceGradient';
import {
    MIN_GRAPHIC_CONTRAST,
    drawnOver,
    groundOf,
    oncePerTheme,
    readableOnAll,
} from '../lib/widgetFamily/colorStepping';
import { neutralColors } from '../lib/widgetFamily/neutralColors';

/** MUI's strongest white overlay on a dark elevated card, as the Neutralstufe counts the cards. */
const STRONGEST_OVERLAY = 0.16;

/**
 * The stops of a Theme-Verlauf on the Widget-Fläche, opaque, in dark mode also under the strongest overlay; none on a
 * plain colour, whose card the family counts already.
 *
 * @param theme - The resolved collection theme.
 * @returns The stops.
 */
function stopsOf(theme: Theme): string[] {
    const paint = surfacePaintOf(theme, 'paper');
    if (!/gradient/.test(paint)) {
        return [];
    }
    const stops = (readGradient(paint)?.points ?? []).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`);
    return theme.palette.mode === 'dark'
        ? stops.flatMap(stop => [stop, drawnOver(stop, '#ffffff', STRONGEST_OVERLAY)])
        : stops;
}

/**
 * The colour of the ticks.
 *
 * @param theme - The resolved collection theme.
 * @returns The Neutralstufe's tick, stepped until it holds 3:1 on every card as it paints.
 */
export const dialTick = oncePerTheme((theme: Theme): string =>
    readableOnAll(
        [...groundOf(theme).textCards.map(({ surface }) => surface), ...stopsOf(theme)],
        neutralColors(theme).tick,
        MIN_GRAPHIC_CONTRAST,
    ),
);
