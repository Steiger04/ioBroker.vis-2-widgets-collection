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
 *
 * A Werttext on a level is stepped against it as well ({@link useWerttext}, `werttextOn`): its source
 * stays the widget's text colour, else the theme's; on the widget's card it is left to the frame. A
 * Tönung or the Bedienakzent on a level is mixed over that level, not against the paper
 * ({@link useToneColors}, {@link useAccentColors}): a chip or the Hinweiszeile on an entry card, a
 * round ± on the detail bar.
 */
import { useTheme } from '@mui/material';
import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import {
    accentColors,
    neutralColors,
    toneColors,
    werttextOn,
    type AccentColors,
    type HeatingTone,
    type NeutralColors,
    type RaisedLevelName,
    type ToneColors,
} from './tones';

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
 * @param minContrast - The least contrast asked on the level (a valve fill as a graphical object,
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

/** The level the calling part lies on: `undefined` on the widget's card. */
function useLevel(): RaisedLevelName | undefined {
    const surface = useContext(NeutralSurfaceContext);
    return surface === 'card' ? undefined : surface;
}

/**
 * The colours of a tone where the calling part lies (`toneColors`): on the widget's card mixed against
 * the paper, on a level of the Erhöhte Fläche over that level.
 *
 * @param tone - The tone; none for a part without one (a quiet Hinweiszeile).
 * @returns The tone's colours; `undefined` without a tone.
 */
export function useToneColors(tone: HeatingTone): ToneColors;
export function useToneColors(tone: HeatingTone | undefined): ToneColors | undefined;
export function useToneColors(tone: HeatingTone | undefined): ToneColors | undefined {
    const theme = useTheme();
    const level = useLevel();
    return tone ? toneColors(theme, tone, level) : undefined;
}

/**
 * The Bedienakzent where the calling part lies (`accentColors`): on the widget's card mixed against
 * the paper, on a level of the Erhöhte Fläche over that level.
 *
 * @returns The Bedienakzent's colours.
 */
export function useAccentColors(): AccentColors {
    return accentColors(useTheme(), useLevel());
}
