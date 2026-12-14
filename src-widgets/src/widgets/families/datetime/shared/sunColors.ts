/**
 * The colours of the sun on the widget's card.
 *
 * @module widgets/families/datetime/shared/sunColors
 * @remarks
 * The sun is a fixed yellow and comes from no theme (ADR-0124 Nachtrag 2026-12-04); what is drawn in it is
 * stepped until it holds 3:1 on every card, on every stop of a Theme-Verlauf, and under Glas over black and over
 * white as well. Pure.
 */
import type { Theme } from '@mui/material/styles';

import { alphaOf } from '@/lib/helper/colorDerivation';
import {
    MIN_GRAPHIC_CONTRAST,
    drawnOver,
    groundOf,
    oncePerTheme,
    readableOnAll,
} from '@/widgets/families/shared/colorStepping';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

/** The yellow of the sun. */
export const SUN_YELLOW = '#fbbf24';

/** Where the sun is drawn: on the bare card, or on the tinted ground of the Kompass on it. */
export type SunGround = 'card' | 'compass';

/**
 * The ground of the Kompass: a trace of the Neutralstufe on the card, for light and shadow to show on.
 *
 * @param theme - The resolved collection theme.
 * @returns The translucent colour.
 */
export const compassGround = (theme: Theme): string => alphaOf(neutralColors(theme).label, 0.09) ?? 'transparent';

/**
 * Everything the sun may be drawn on.
 *
 * @param theme - The resolved collection theme.
 * @param ground - On the bare card, or on the ground of the Kompass: there the rim lies on the bare card still.
 * @returns The opaque colours: every card as it paints, under Glas over black and over white as well.
 */
export function sunGrounds(theme: Theme, ground: SunGround = 'card'): string[] {
    const { painted, textCards } = groundOf(theme);
    const cards = [...painted, ...textCards.map(({ surface }) => surface)];
    return ground === 'compass' ? [...cards, ...cards.map(card => drawnOver(card, compassGround(theme)))] : cards;
}

/** The colours of the line the sun takes, each at least 3:1 on every card. */
export interface SunColors {
    /** Where it has shone. */
    readonly lit: string;
    /** Below the horizon. */
    readonly night: string;
}

/**
 * The colours of the line the sun takes.
 *
 * @param theme - The resolved collection theme.
 * @param ground - What it is drawn on.
 * @returns The colours.
 */
export const sunColors = oncePerTheme((theme: Theme, ground?: SunGround): SunColors => {
    const lit = readableOnAll(sunGrounds(theme, ground), SUN_YELLOW, MIN_GRAPHIC_CONTRAST);
    return { lit, night: neutralColors(theme).label };
});
