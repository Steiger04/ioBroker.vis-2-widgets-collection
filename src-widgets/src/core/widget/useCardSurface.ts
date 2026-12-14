/**
 * A surface a widget gives its card (CONTEXT "Kartenanstrich"): what lies behind its Rahmenfläche and
 * Inhaltsfläche in place of the Widget-Fläche, and the colour of every text on it.
 *
 * @module core/widget/useCardSurface
 * @remarks
 * A widget hands it to its frame (CollectionBase `surface`) and to its Mini-Dialog. The frame publishes
 * it to the contents while it paints it: under an own frame or content colour and without the card it
 * does not (`core/widget/cardPaint`), and the contents take their colours as on every card.
 */

import { createContext, useContext } from 'react';

/** A surface of a widget's own behind its card, whole. */
export interface CardSurface {
    /** What it paints, opaque: a colour or one linear or radial gradient. Under Glas it tints the glass. */
    readonly paint: string;
    /** The least opacity (0..1) it covers with under Glas; a denser glass of the theme stays. */
    readonly glassOpacity: number;
    /** The colour of every text on it, header and footer of the frame included. */
    readonly text: string;
}

/** The surface the contents lie on — provided by CollectionBase and the Mini-Dialog only. */
export const CardSurfaceContext = createContext<CardSurface | undefined>(undefined);

/**
 * The surface of the widget's own the contents lie on.
 *
 * @returns The surface; `undefined` when the contents lie on a card like every other.
 */
export default function useCardSurface(): CardSurface | undefined {
    return useContext(CardSurfaceContext);
}

/**
 * The text colour of everything on a surface: what inherits it, and every Typography, which would
 * otherwise take the colour the widget's vis-2 CSS sets.
 *
 * @param surface - The surface; absent: none.
 * @returns The `sx` fragment of the painted element; empty without a surface.
 */
export function surfaceTextSx(surface: CardSurface | undefined): Record<string, unknown> {
    return surface ? { color: surface.text, '& .MuiTypography-root': { color: surface.text } } : {};
}

/**
 * The keyboard focus of a part that fills its area: a ring just inside its edge.
 *
 * @param surface - The surface the part lies on; absent: none.
 * @returns The `sx` fragment of the focused state: on a surface of the type's own the ring takes its text
 * colour, which reads there — the primary colour need not.
 */
export function focusRingSx(surface: CardSurface | undefined): Record<string, unknown> {
    return { outline: '2px solid', outlineColor: surface?.text ?? 'primary.main', outlineOffset: -2 };
}
