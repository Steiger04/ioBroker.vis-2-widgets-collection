/**
 * The surface a heating part lies on, for the Neutralstufe's label (ADR-0124 Nachtrag 2026-11-29
 * design review).
 *
 * @module lib/heating/neutralSurface
 * @remarks
 * A label is stepped against the surface it lies on: on the widget's card it takes the Neutralstufe's
 * `label`, on a level of the Erhöhte Fläche that level's `label` (`lib/heating/tones`). A part that
 * stands as an Erhöhte Fläche names its level for its content ({@link OnRaisedSurface}); a part
 * drawing a label reads the Neutralstufe through {@link useNeutralColors} and needs to know nothing
 * of where it lies — the Kartenkopf, the Hinweiszeile and a neutral chip read the same on the card
 * and on an entry card. The context reaches only the components rendered inside the raised part:
 * the part itself, which draws the surface, names its level's label directly (`raised.first.label`).
 * A portal keeps the context of where it is declared, so a dialog belongs outside the raised part
 * (as the entry dialog does).
 */
import { useTheme } from '@mui/material';
import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import { neutralColors, type NeutralColors } from './tones';

/** The surface a part lies on: the widget's card, or a level of the Erhöhte Fläche. */
export type NeutralSurface = 'card' | 'first' | 'second';

const NeutralSurfaceContext = createContext<NeutralSurface>('card');

/**
 * Names the level of the Erhöhte Fläche its children lie on.
 *
 * @param props - Component props.
 * @param props.level - The level: `first` on the widget's card, `second` on a first-level part.
 * @param props.children - The part's content.
 * @returns The children on that level.
 */
export function OnRaisedSurface({
    level,
    children,
}: {
    level: Exclude<NeutralSurface, 'card'>;
    children?: ReactNode;
}): ReactElement {
    return <NeutralSurfaceContext.Provider value={level}>{children}</NeutralSurfaceContext.Provider>;
}

/**
 * The Neutralstufe where the calling part lies: its `label` stepped against that surface.
 *
 * @returns The Neutralstufe of the theme, with the label of the surface beneath.
 */
export function useNeutralColors(): NeutralColors {
    const quiet = neutralColors(useTheme());
    const surface = useContext(NeutralSurfaceContext);
    return surface === 'card' ? quiet : { ...quiet, label: quiet.raised[surface].label };
}
