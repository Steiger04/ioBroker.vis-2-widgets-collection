/**
 * The element of the widget's card — its Rahmenfläche, header and footer included —, for a part a
 * widget lays over all of it.
 *
 * @module core/widget/useCardElement
 * @remarks
 * The frame (CollectionBase) publishes it to the contents. A widget renders its part into it through a
 * portal and reads nothing of the frame's DOM, so the frame may restructure freely (as with the
 * Content-Box, ADR-0098).
 */

import { createContext, useContext } from 'react';

/** The card's element, `null` until it mounts — provided by CollectionBase around its children. */
export const CardElementContext = createContext<HTMLElement | null>(null);

/**
 * The element of the surrounding card.
 *
 * @returns The element; `null` until it mounts and outside CollectionBase.
 */
export default function useCardElement(): HTMLElement | null {
    return useContext(CardElementContext);
}
