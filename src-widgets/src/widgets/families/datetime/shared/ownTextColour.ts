/**
 * The widget's own text colour (vis-2 „Farbe“) for the parts the family draws in the Werttext.
 *
 * @module widgets/families/datetime/shared/ownTextColour
 * @remarks
 * The frame's Paper gives its content the theme's text colour (or that of the widget's own surface); the vis-2
 * „Farbe“ reaches the texts only, through the theme's typography. A drawing in `currentColor` (the hands of the
 * clock face, the Terminbögen) would keep the theme's colour beside a time in the widget's own one. A layer that
 * sets this colour lets its `currentColor` be the Werttext again: the widget's text colour, else what the frame gives.
 */
import { useContext } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';

/**
 * The widget's own text colour.
 *
 * @returns The vis-2 „Farbe“ where one is set; `undefined` otherwise, so the layer keeps what the frame gives it.
 */
export function useOwnTextColour(): string | undefined {
    const { widget } = useContext(CollectionContext);
    const color = (widget?.style as { color?: unknown } | undefined)?.color;
    return typeof color === 'string' && color.trim() ? color : undefined;
}
