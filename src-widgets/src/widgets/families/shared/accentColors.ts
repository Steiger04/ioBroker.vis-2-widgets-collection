/**
 * The Bedienakzent: the theme's primary colour in the shades of a Tönung, for what a user sets or
 * chooses (ADR-0124 Nachtrag 2026-11-27; shared since Nachtrag 2026-12-07 „the Bedienakzent leaves too“).
 *
 * @module widgets/families/shared/accentColors
 * @remarks
 * A setting, never a state, so it reads the same whatever a widget shows. The line takes the primary
 * itself, stepped until 3:1 on every card as it paints and on its own tint (a graphical object, ADR-0124
 * Nachtrag 2026-12-08); surfaces take its tint (on the card the
 * shared tinted surface, `widgets/families/shared/tintedSurface`; on a level of the Erhöhte Fläche the shared
 * tint's start values and steps, rest and hover stepped together), the hover a step stronger; a sign or
 * text on them is stepped until 4.5:1 on both. A bare sign on a level, without a surface of its own, is
 * stepped against that level ({@link accentOnRaised}).
 *
 * It builds on the Neutralstufe and its Erhöhte Fläche (`widgets/families/shared/neutralColors`): lying on a
 * level, the accent is mixed over that level, not against the paper; where its tint leaves no text
 * 4.5:1, the tint colour steps back towards the level. Contrast, stepping and text under the
 * Flächenmaterial Glas are those of `widgets/families/shared/colorStepping`.
 *
 * Every returned colour is opaque, except the tints on a level (checked against the level over every
 * card). Pure and component-free, each derivation computed once per theme object; never throws on an
 * unreadable theme colour. The hook that finds where a part lies: `widgets/families/shared/accentSurface`.
 */

import type { Theme } from '@mui/material/styles';

import { channelsOf } from '@/lib/helper/colorDerivation';
import {
    MIN_CONTRAST,
    MIN_GRAPHIC_CONTRAST,
    colorOf,
    contrastOrNone,
    drawnGrounds,
    drawnOver,
    groundOf,
    groundsOver,
    oncePerTheme,
    readableOnAll,
    readableOnGrounds,
    readsOn,
    type TextGround,
} from './colorStepping';
import {
    HOVER_TINT_FACTOR,
    neutralColors,
    raisedBackdrops,
    raisedTextBackdrops,
    type RaisedLevelName,
} from './neutralColors';
import { TINT_ALPHA, stepBackUntilReadable, tintedSurface, tintsOver } from './tintedSurface';

/**
 * The opaque surfaces a level of the Erhöhte Fläche shows at rest over every card a text stands on
 * (`textCards`): beneath a part on it while the pointer hovers that part — one pointer hovers one
 * thing, a part raised above a card's tap surface takes the pointer from the card.
 */
function restingBackdrops(theme: Theme, level: RaisedLevelName): TextGround[] {
    const { raised } = neutralColors(theme);
    return groundsOver(groundOf(theme).textCards, card => {
        const first = drawnOver(card, raised.first.surface);
        return [level === 'first' ? first : drawnOver(first, raised.second.surface)];
    });
}

/** The colour stepped until it reaches `minContrast` on the one surface ({@link readableOnAll}). */
function readableOn(surface: string, color: string, minContrast = MIN_CONTRAST): string {
    return readableOnAll([surface], color, minContrast);
}

/**
 * The tint a part lays over a translucent surface while hovered, so both together give `hover`: a
 * resting part inside a frame with a faint surface, on which the Neutralstufe's label keeps 4.5:1 —
 * the hover laid on the surface as it is would stack to a stronger tint (down to 4.0:1 in a dark
 * preset). Both are translucent tints of one colour, so the rest is `1 − (1 − hover) / (1 − surface)`.
 *
 * @param surface - The surface beneath, a translucent tint (or opaque).
 * @param hover - The hover both together should give, a translucent tint of the same colour.
 * @returns The part's hover tint; the hover itself over an opaque surface.
 */
export function hoverOnSurface(surface: string, hover: string): string {
    const under = channelsOf(surface)?.alpha ?? 1;
    const tint = channelsOf(hover);
    if (under >= 1 || !tint) {
        return hover;
    }
    const alpha = Math.max(0, 1 - (1 - tint.alpha) / (1 - under));
    return `rgba(${Math.trunc(tint.r)}, ${Math.trunc(tint.g)}, ${Math.trunc(tint.b)}, ${Math.round(alpha * 10000) / 10000})`;
}

/** The colours of the Bedienakzent. */
export interface AccentColors {
    /**
     * Opaque line colour for an arc, a handle or a frame, at least 3:1 on every card as it paints and on
     * {@link AccentColors.surface} (on a level: on the level).
     */
    line: string;
    /**
     * Tinted surface of a key, a lit toggle or a track. Opaque on the widget's card; on a level of the
     * Erhöhte Fläche translucent, laid over the level.
     */
    surface: string;
    /** Hover surface, a step stronger than {@link AccentColors.surface}; opaque or translucent like it. */
    hover: string;
    /** Opaque sign and text colour on the surface, at least 4.5:1 on the surface and its hover. */
    text: string;
}

/**
 * The theme's primary colour (or the fallback), and that colour drawn opaque over the paper's base.
 *
 * @param theme - The resolved collection theme.
 * @returns Both colours.
 */
function primaryOf(theme: Theme): { primary: string; primaryOnPaper: string } {
    const { fallback, base } = groundOf(theme);
    const primary = colorOf(theme.palette.primary?.main, fallback.primary);
    return { primary, primaryOnPaper: drawnOver(base, primary) };
}

/**
 * The colours of the Bedienakzent in the given theme: the theme's primary colour in the shades of a
 * Tönung (ADR-0124 Nachtrag 2026-11-27).
 *
 * On a level of the Erhöhte Fläche the surfaces are mixed over that level, not against the paper
 * (ADR-0124 Nachtrag 2026-11-29 design review): translucent tints at the same alphas that never sink
 * below the level ({@link tintsOver}); text stepped until 4.5:1 on both, the line until 3:1 on the
 * level, over every card — the resting surface over the level at rest and hovered, the hovered one
 * over the level at rest (one pointer hovers one thing). Where no text reaches 4.5:1 on a tint (a pale
 * primary in dark mode), the tint colour steps back towards the level until one does (ADR-0124
 * decision 3).
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param on - The level of the Erhöhte Fläche the accent lies on; none on the widget's card.
 * @returns Line, surface, hover and text colours (surface and hover translucent on a level).
 */
export const accentColors = oncePerTheme((theme: Theme, on?: RaisedLevelName): AccentColors => {
    const { mode, base, painted } = groundOf(theme);
    const { primary, primaryOnPaper } = primaryOf(theme);

    if (on) {
        const backdrops = raisedBackdrops(theme, on);
        const textBackdrops = raisedTextBackdrops(theme, on);
        const resting = restingBackdrops(theme, on);
        const lighter = mode === 'dark';
        const line = readableOnAll(backdrops, primaryOnPaper, MIN_GRAPHIC_CONTRAST);
        /** The tints of a colour, and the sign stepped until 4.5:1 on every surface they show. */
        const accentOf = (color: string): AccentColors & { reads: boolean } => {
            const [surface, hover] = tintsOver(
                color,
                [TINT_ALPHA[mode], TINT_ALPHA[mode] * HOVER_TINT_FACTOR],
                backdrops,
                lighter,
            );
            // One pointer: the hovered surface lies over the level at rest, the resting one over it in either state.
            const drawn = [...drawnGrounds(textBackdrops, surface), ...drawnGrounds(resting, hover)];
            const text = readableOnGrounds(drawn, primaryOnPaper);
            const reads = readsOn(text, drawn);
            return { line, surface, hover, text, reads };
        };
        // A pale primary in dark mode (a deep one in light mode) can tint the hover so far towards the
        // sign that not even white (black) reads on it: the tint colour steps back towards the level
        // until the sign reads — still on the mode's side of the level (tintsOver).
        return stepBackUntilReadable(primaryOnPaper, lighter, accentOf);
    }
    // On the card the resting surface is the shared tinted surface; the hover a step stronger and the
    // sign readable on both stay here. On a level the rest tint is stepped together with the hover
    // tint (above), which the shared tint does not do.
    const { surface } = tintedSurface(theme, primary);
    const hover = drawnOver(base, primary, TINT_ALPHA[mode] * HOVER_TINT_FACTOR);
    // A sign readable on the stronger hover tint reads on the rest tint as well; checked by test.
    const onHover = readableOn(hover, primaryOnPaper);
    const text = contrastOrNone(onHover, surface) >= MIN_CONTRAST ? onHover : readableOn(surface, onHover);
    // The line holds on every card as it paints and on its own tint (ADR-0124 Nachtrag 2026-12-08).
    return { line: readableOnAll([...painted, surface], primaryOnPaper, MIN_GRAPHIC_CONTRAST), surface, hover, text };
});

/**
 * A bare sign in the Bedienakzent — no accent surface of its own — on a level of the Erhöhte Fläche
 * (ADR-0124 Nachtrag 2026-11-29 design review). The accent text is stepped against its own tint only;
 * on a level it lies on that level's surface instead. So the primary on the paper is stepped
 * (lightened in dark mode, darkened in light mode) until it reaches 4.5:1 on the level at rest and
 * hovered (the area around the sign under the pointer), over every card. On the second level the first
 * lies beneath at rest, or hovered while the pointer lies on the part holding the sign — then the
 * sign's area rests: one pointer hovers one of them.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param level - The level the sign lies on.
 * @returns The opaque sign colour.
 */
export const accentOnRaised = oncePerTheme((theme: Theme, level: RaisedLevelName): string =>
    readableOnGrounds(raisedTextBackdrops(theme, level), primaryOf(theme).primaryOnPaper),
);
