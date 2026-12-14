/**
 * The surface a part of a widget lies on, for the Neutralstufe's label (ADR-0124 Nachtrag 2026-11-29
 * design review).
 *
 * @module widgets/families/shared/neutralSurface
 * @remarks
 * A label is stepped against the surface it lies on: on the widget's card it takes the Neutralstufe's
 * `label`, on a level of the Erhöhte Fläche that level's `label` (`widgets/families/shared/neutralColors`). A
 * part that stands as an Erhöhte Fläche names its level for its content ({@link OnRaisedSurface}); a
 * part drawing a label reads the Neutralstufe through {@link useNeutralColors} and needs to know nothing
 * of where it lies. The context reaches only the components rendered inside the raised part: the part
 * itself, which draws the surface, names its level's label directly (`raised.first.label`).
 * A portal keeps the context of where it is declared, so a dialog belongs outside the raised part.
 *
 * A Werttext on a level is stepped against it as well ({@link useWerttext}, `werttextOn`): its source
 * stays the widget's text colour, else the theme's; on the widget's card it is left to the frame. A
 * colour a family builds itself is mixed over the level as well: {@link useRaisedLevel} names it.
 */
import { useTheme } from '@mui/material';
import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';
import { neutralColors, type NeutralColors, type RaisedLevelName } from './neutralColors';
import { werttextOn } from './werttext';

/** The surface a part lies on: the widget's card, or a level of the Erhöhte Fläche. */
export type NeutralSurface = 'card' | RaisedLevelName;

const NeutralSurfaceContext = createContext<NeutralSurface>('card');

/**
 * Names the level of the Erhöhte Fläche its children lie on.
 *
 * @param props - Component props.
 * @param props.level - The level: `first` on the widget's card, `second` on a first-level part.
 * @param props.children - The part's content.
 * @returns The children on that level.
 */
export function OnRaisedSurface({ level, children }: { level: RaisedLevelName; children?: ReactNode }): ReactElement {
    return <NeutralSurfaceContext.Provider value={level}>{children}</NeutralSurfaceContext.Provider>;
}

/**
 * The Neutralstufe where the calling part lies: its `label` and its `line` stepped against that surface.
 *
 * @returns The Neutralstufe of the theme, with the label and the line of the surface beneath.
 */
export function useNeutralColors(): NeutralColors {
    const quiet = neutralColors(useTheme());
    const surface = useContext(NeutralSurfaceContext);
    if (surface === 'card') {
        return quiet;
    }
    const { label, line } = quiet.raised[surface];
    return { ...quiet, label, line };
}

/**
 * The colour of a Werttext where the calling part lies: on a level of the Erhöhte Fläche its source —
 * the widget's text colour (vis-2 „Farbe“), else the theme's — stepped against that level
 * (`werttextOn`); on the widget's card none, so it keeps what the frame gives it.
 *
 * @param level - The level, for a part that draws the surface itself and so lies outside its own
 * {@link OnRaisedSurface}; else the level the part lies on.
 * @param minContrast - The least contrast asked on the level (a fill as a graphical object,
 * `MIN_GRAPHIC_CONTRAST`); none for a text.
 * @returns The Werttext's colour on a level; `undefined` on the widget's card.
 */
export function useWerttext(level: RaisedLevelName, minContrast?: number): string;
export function useWerttext(level?: RaisedLevelName, minContrast?: number): string | undefined;
export function useWerttext(level?: RaisedLevelName, minContrast?: number): string | undefined {
    const theme = useTheme();
    const surface = useContext(NeutralSurfaceContext);
    const { widget } = useContext(CollectionContext);
    const on = level ?? (surface === 'card' ? undefined : surface);
    if (!on) {
        return undefined;
    }
    const color = (widget?.style as { color?: unknown } | undefined)?.color;
    return werttextOn(theme, typeof color === 'string' && color.trim() ? color : undefined, on, minContrast);
}

/**
 * The level of the Erhöhte Fläche the calling part lies on, for a colour a family lays over it.
 *
 * @returns The level; `undefined` on the widget's card.
 */
export function useRaisedLevel(): RaisedLevelName | undefined {
    const surface = useContext(NeutralSurfaceContext);
    return surface === 'card' ? undefined : surface;
}
