/**
 * The colours of the sun on the widget's card.
 *
 * @module lib/datetime/sunColors
 * @remarks
 * The sun is a fixed yellow and comes from no theme (ADR-0124 Nachtrag 2026-12-04); what is drawn in it is
 * stepped until it holds 3:1 on every card, under Glas over black and over white as well. Pure.
 */
import type { Theme } from '@mui/material/styles';

import {
    MIN_GRAPHIC_CONTRAST,
    blackOrWhite,
    groundOf,
    oncePerTheme,
    raisedTint,
    readableOnAll,
    rgbOf,
} from '../widgetFamily/colorStepping';
import { neutralColors } from '../widgetFamily/neutralColors';

/** The yellow of the sun. */
export const SUN_YELLOW = '#fbbf24';

/** The colours of the line the sun takes, each at least 3:1 on every card. */
export interface SunColors {
    /** Where it has shone. */
    readonly lit: string;
    /** Where it will: translucent, as faint as it may be. */
    readonly ahead: string;
    /** Below the horizon. */
    readonly night: string;
}

/**
 * The colours of the line the sun takes.
 *
 * @param theme - The resolved collection theme.
 * @returns The colours.
 */
export const sunColors = oncePerTheme((theme: Theme): SunColors => {
    const cards = groundOf(theme).textCards.map(({ surface }) => surface);
    const lit = readableOnAll(cards, SUN_YELLOW, MIN_GRAPHIC_CONTRAST);
    const ahead = raisedTint(
        rgbOf(lit),
        cards.map(card => ({ under: card, against: card })),
        MIN_GRAPHIC_CONTRAST,
        blackOrWhite(cards[0]) === '#fff',
    );
    return { lit, ahead, night: neutralColors(theme).label };
});
