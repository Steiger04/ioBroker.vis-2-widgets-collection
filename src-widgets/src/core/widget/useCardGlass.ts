/**
 * The glass of the card a widget's contents lie in (ADR-0126 no. 4, glass on glass).
 *
 * @module core/widget/useCardGlass
 * @remarks
 * CollectionBase publishes it around its children while its Rahmenfläche paints glass and its
 * Inhaltsfläche inherits — the Inhaltsfläche then paints the inner tint, and every surface of the
 * contents that would paint the Widget-Fläche paints it too (`innerGlassStyle`,
 * core/theme/surfaceMaterial). Under an own frame or content colour, without the card and outside the
 * frame there is none, and such a surface paints as before.
 */

import { createContext, useContext } from 'react';

import type { Glass } from '@/core/theme/surfaceMaterial';

/** The glass of the surrounding card — provided by CollectionBase only. */
export const CardGlassContext = createContext<Glass | undefined>(undefined);

/**
 * The glass of the card the contents lie in.
 *
 * @returns Opacity and blur of the card's glass; `undefined` when the contents lie on no glass.
 */
export default function useCardGlass(): Glass | undefined {
    return useContext(CardGlassContext);
}
