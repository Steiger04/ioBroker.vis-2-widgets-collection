/**
 * Every surface a part of the family may lie on, as it paints: what the colours of the family hold their contrast on
 * beyond the cards the Neutralstufe counts (spec „Theme und Farbe“; ADR-0124, ADR-0126).
 *
 * @module lib/datetime/paintedCards
 * @remarks
 * The shared layer steps against the paper and, in dark mode, the paper under MUI's strongest card overlay, and texts
 * also against the glass cards at their worst (`lib/widgetFamily/colorStepping`). A Theme-Verlauf paints the card
 * stop by stop; a Mini-Dialog (the Stellfläche, a type opened from its tile) stays opaque under Glas and in dark mode
 * lies under MUI's overlay of a dialog. Pure.
 */
import { getOverlayAlpha, type Theme } from '@mui/material/styles';

import { readGradient } from '../helper/gradientReading';
import { surfacePaintOf } from '../theme/surfaceGradient';
import { MIN_CONTRAST, drawnOver, groundOf } from '../widgetFamily/colorStepping';

/** MUI's strongest white overlay on a dark elevated card, as the Neutralstufe counts the cards. */
const STRONGEST_OVERLAY = 0.16;

/** The elevation of MUI's dialog paper. */
const DIALOG_ELEVATION = 24;

/**
 * The stops of a Theme-Verlauf on the Widget-Fläche, opaque, in dark mode also under the strongest overlay; none on a
 * plain colour, whose card the family counts already.
 */
function stopsOf(theme: Theme): string[] {
    const paint = surfacePaintOf(theme, 'paper');
    if (!/gradient/.test(paint)) {
        return [];
    }
    // A translucent stop shows what lies beneath the card: it drops only itself, the opaque stops still count.
    const stops = (readGradient(paint)?.stops ?? []).flatMap(({ channels }) =>
        channels && channels.alpha >= 1 ? [`rgb(${channels.r}, ${channels.g}, ${channels.b})`] : [],
    );
    return theme.palette.mode === 'dark'
        ? stops.flatMap(stop => [stop, drawnOver(stop, '#ffffff', STRONGEST_OVERLAY)])
        : stops;
}

/**
 * The cards of a theme as they paint.
 *
 * @param theme - The resolved collection theme.
 * @returns The opaque cards (the paper, its overlay in dark mode, every stop of a Theme-Verlauf) and, under Glas, the
 *   glass cards at their worst.
 */
export function cardsAsPainted(theme: Theme): { opaque: string[]; glass: string[] } {
    const { cards, textCards } = groundOf(theme);
    // The shared layer counts the glass cards among what a text stands on, at less than 4.5:1.
    const glass = textCards.filter(({ minimum }) => minimum < MIN_CONTRAST).map(({ surface }) => surface);
    return { opaque: [...cards, ...stopsOf(theme)], glass };
}

/**
 * The paper of a Mini-Dialog: opaque under Glas, in dark mode under MUI's overlay of a dialog.
 *
 * @param theme - The resolved collection theme.
 * @returns Its colour, opaque.
 */
export function dialogPaperOf(theme: Theme): string {
    const { mode, base } = groundOf(theme);
    return mode === 'dark' ? drawnOver(base, '#ffffff', getOverlayAlpha(DIALOG_ELEVATION)) : base;
}
