/**
 * The Neutralstufe: the shades the quiet parts of a widget are drawn in (ADR-0124 Nachtrag 2 2026-11-27).
 *
 * @module widgets/families/shared/neutralColors
 * @remarks
 * It gives the quiet parts — lines, the scale, labels, the resting pills — a light primary hue: the
 * secondary text colour on the paper with a fifth of the primary mixed in. Lines are stepped until 2:1,
 * ticks until 3:1, labels until 4.5:1, each on every card the widget may stand on (in dark mode also
 * the paper under the counted card overlay of 0.16 white, `widgets/families/shared/colorStepping`) and the
 * labels on the resting pill surface and its hover as well; lines and ticks also on every card as it paints — each stop of a Theme-Verlauf and
 * the Mini-Dialog's paper (ADR-0124 Nachtrag 2026-12-08).
 *
 * The **Erhöhte Fläche** and its **Haarlinie** (ADR-0124 Nachtrag 2026-11-29 design review) are two
 * more shades of the Neutralstufe, built from the same hue as a translucent tint whose alpha is
 * stepped until, drawn over every card, it stands 1.3:1 off it (`raised.first`), again 1.3:1 off that
 * level at rest and hovered over every card (`raised.second`), each hover 1.1:1 off its rest; the
 * Haarlinie (`hairline`) 1.5:1 off every card. Translucent, they keep their distance to the card they
 * lie on nearly constant (ADR-0124 Nachtrag 2026-11-29 design review, no. 1: an opaque level stepped
 * against the lightest card lay at 2.17:1 on the plain dark paper). They lie lighter than what is
 * beneath in dark mode, darker in light mode. Each level carries its own opaque label, 4.5:1 on its
 * surface and hover over every card. Text wins (ADR-0124 decision 3): where not even white (dark) or
 * black (light) would read 4.5:1 on a level at its full standoff — a light paper in dark mode under
 * the counted card overlay —, the level stands off only as far as that text still reads.
 *
 * Every other returned colour is opaque, so the contrast holds whatever lies beneath the surface —
 * except the pill surface and its hover (a faint translucent primary that takes on the card it lies on;
 * the labels on it are checked against every card beneath). How a colour is stepped, and to which
 * contrast a text under the Flächenmaterial Glas: `widgets/families/shared/colorStepping`. A colour a family
 * lays over a level is mixed over what the level shows ({@link raisedBackdrops}).
 * Pure and component-free, derived once per theme object; never throws on an unreadable theme colour.
 */

import type { Theme } from '@mui/material/styles';

import { channelsOf } from '@/lib/helper/colorDerivation';
import {
    CONTRAST_STEP,
    MIN_GRAPHIC_CONTRAST,
    colorOf,
    contrastOrNone,
    drawnGrounds,
    drawnOver,
    groundOf,
    groundsOver,
    oncePerTheme,
    raisedTint,
    readableOnAll,
    readableOnGrounds,
    readsOn,
    rgbOf,
    type Place,
    type TextGround,
} from './colorStepping';

/** WCAG 2:1 for the quiet lines (pill borders, rules) against the card. */
const MIN_LINE_CONTRAST = 2;

/** Share of the primary colour mixed into the Neutralstufe's secondary text colour. */
const NEUTRAL_HUE_SHARE = 0.2;

/** Alpha of the Neutralstufe's translucent pill surface, per mode. */
const NEUTRAL_SURFACE_ALPHA = { dark: 0.06, light: 0.05 } as const;

/** How much stronger the hover tint of a surface is than its rest tint. */
export const HOVER_TINT_FACTOR = 1.75;

/** The Erhöhte Fläche against the surface beneath it, per level (ADR-0124 Nachtrag 2026-11-29 design review). */
export const MIN_RAISED_CONTRAST = 1.3;

/** The Haarlinie, the quiet edge of a raised card or button, against the surface beneath it. */
const MIN_HAIRLINE_CONTRAST = 1.5;

/** A raised level's hover against its resting surface: one step stronger. */
const MIN_RAISED_HOVER_CONTRAST = 1.1;

/** Start alpha of a quiet line or tick over the paper, raised until it reaches its contrast. */
const NEUTRAL_LINE_START = 0.2;

/** Step by which a level of the Erhöhte Fläche gives up its standoff where its text would not read. */
const STANDOFF_STEP = 0.05;

/** A level of the Erhöhte Fläche: the first on the widget's card, the second on a first-level part. */
export type RaisedLevelName = 'first' | 'second';

/** One level of the Erhöhte Fläche: its resting surface and its hover. */
export interface RaisedLevel {
    /** Translucent surface colour of the level at rest, laid over what lies beneath. */
    surface: string;
    /**
     * Translucent surface colour of the level under the pointer, a step stronger than
     * {@link RaisedLevel.surface} — it replaces the rest, it is not laid on it.
     */
    hover: string;
    /**
     * Opaque label colour on this level, at least 4.5:1 on its surface and its hover over every card:
     * the Neutralstufe label stepped against the surface it lies on.
     */
    label: string;
    /**
     * Opaque line colour on this level (pill borders, field outlines), at least 2:1 on its surface and
     * its hover over every card: the Neutralstufe line stepped against the surface it lies on.
     */
    line: string;
}

/** The colours of the Neutralstufe. */
export interface NeutralColors {
    /** Opaque line colour (pill borders, rules), at least 2:1 on every card as it paints (`groundOf` `painted`). */
    line: string;
    /** Opaque colour of the scale's ticks, at least 3:1 on every card as it paints (`groundOf` `painted`). */
    tick: string;
    /**
     * Opaque label colour, at least 4.5:1 on every card and on the pill surface and its hover. A label
     * on the Erhöhte Fläche takes its level's {@link RaisedLevel.label}.
     */
    label: string;
    /** Translucent primary: the resting pill's faint surface. */
    surface: string;
    /** Translucent primary, a step stronger than {@link NeutralColors.surface}: the resting pill's hover. */
    hover: string;
    /**
     * The Erhöhte Fläche (CONTEXT): how an inner part stands off the surface beneath by tone, not by a
     * line — lighter in dark mode, darker in light mode, a translucent tint of the Neutralstufe's hue.
     */
    raised: {
        /**
         * First level, a part lying on the widget's card (an inner card, a button, a track). Over every card, at rest and under the
         * pointer at least 1.3:1 off it; the hover at least 1.1:1 off the rest.
         */
        first: RaisedLevel;
        /**
         * Second level, a part lying on a first-level part (a bar on an inner card): laid over the first
         * level at rest and hovered over every card (a pointer on the bar may hover the inner card
         * beneath), at least 1.3:1 off it; the hover (a part of it, in place of the rest) at least 1.1:1 off the rest.
         */
        second: RaisedLevel;
    };
    /**
     * The Haarlinie (CONTEXT): the quiet edge of a first-level card or a resting button, a
     * translucent tint, over every card at least 1.5:1 off it — visible,
     * clearly quieter than {@link NeutralColors.line}. Drawn over the card, not over the part's own
     * surface (the part clips its background to its padding box). Not drawn where the surface alone
     * is enough (a bar, a track).
     */
    hairline: string;
}

/**
 * Every opaque surface a level of the Erhöhte Fläche shows over the given cards, under one pointer:
 * the first level at rest and hovered; the second at rest and hovered over the resting first, and at
 * rest over the hovered first — a pointer on a second-level bar may hit the tap surface of
 * the inner card beneath (the card takes its hover beneath the bar), on a sign of the bar it hovers the
 * area around the sign.
 */
function backdropsOf(
    cards: readonly string[],
    raised: { first: RaisedLevel; second?: RaisedLevel },
    level: RaisedLevelName,
): string[] {
    return cards.flatMap(card => {
        const first = drawnOver(card, raised.first.surface);
        const firstHover = drawnOver(card, raised.first.hover);
        if (level === 'first' || !raised.second) {
            return [first, firstHover];
        }
        const { second } = raised;
        return [
            drawnOver(first, second.surface),
            drawnOver(first, second.hover),
            drawnOver(firstHover, second.surface),
        ];
    });
}

/**
 * The colours of the Neutralstufe in the given theme: the quiet parts with a light primary hue
 * (ADR-0124 Nachtrag 2 2026-11-27).
 *
 * The Erhöhte Fläche and the Haarlinie (ADR-0124 Nachtrag 2026-11-29 design review) take the same
 * hue as a translucent tint, its alpha stepped from faint to full until, drawn over every surface
 * beneath, it reaches its contrast and lies on the mode's side of it (lighter in dark mode, darker in
 * light mode); a part asking for more than the full hue takes white or black as the tint. Each level carries its own label,
 * stepped against that level only, so a label on the card keeps its colour. Types name only the role
 * (`raised.first`, `raised.second`, `hairline`), never colour values of their own.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @returns Opaque line, tick and label colours, translucent raised levels and hairline (each level
 * with its opaque label), and a translucent pill surface and hover.
 */
export const neutralColors = oncePerTheme((theme: Theme): NeutralColors => {
    const { mode, fallback, base, cards, painted, textCards } = groundOf(theme);
    const primary = colorOf(theme.palette.primary?.main, fallback.primary);

    const secondaryOnPaper = drawnOver(base, colorOf(theme.palette.text?.secondary, fallback.text));
    const hue = drawnOver(secondaryOnPaper, primary, NEUTRAL_HUE_SHARE);

    /** The hue over the paper, from faint to full, until it reaches `minContrast` on each of `grounds`. */
    const quiet = (minContrast: number, grounds: readonly string[]): string => {
        for (let opacity = NEUTRAL_LINE_START; opacity < 1; opacity += CONTRAST_STEP) {
            const candidate = drawnOver(base, hue, opacity);
            if (grounds.every(card => contrastOrNone(candidate, card) >= minContrast)) {
                return candidate;
            }
        }
        return readableOnAll(grounds, drawnOver(base, hue), minContrast);
    };

    const primaryAlpha = Math.min(1, Math.max(0, channelsOf(primary)?.alpha ?? 1));
    const translucent = (opacity: number): string => {
        const alpha = Math.round(opacity * primaryAlpha * 1000) / 1000;
        const [r, g, b] = rgbOf(primary).map(channel => Math.round(channel));
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };
    const surfaceOpacity = NEUTRAL_SURFACE_ALPHA[mode];
    const surface = translucent(surfaceOpacity);
    const hover = translucent(surfaceOpacity * HOVER_TINT_FACTOR);
    const beneath = groundsOver(textCards, card => [
        card,
        drawnOver(card, primary, surfaceOpacity),
        drawnOver(card, primary, surfaceOpacity * HOVER_TINT_FACTOR),
    ]);

    // The Erhöhte Fläche: a translucent tint, lighter than the surface beneath in dark mode, darker in
    // light mode — it keeps its distance to whatever card it lies on nearly constant.
    const lighter = mode === 'dark';
    const fullHue = drawnOver(base, hue);
    const line = quiet(MIN_LINE_CONTRAST, painted);
    // A level's line is stepped from the line on the cards the levels are built over, not from the line
    // on every card as it paints: a level line that holds stays as it was (ADR-0124 Nachtrag 2026-12-08).
    const lineOnCards = quiet(MIN_LINE_CONTRAST, cards);
    const raise = (places: readonly Place[], minContrast: number): string =>
        raisedTint(rgbOf(hue), places, minContrast, lighter);
    /** The extreme text of the mode: what reads best on a level lying lighter (dark) or darker (light). */
    const extreme = lighter ? '#fff' : '#000';
    /**
     * A level over each of the opaque `unders`: its rest, its hover a step stronger, its line on
     * both; its label on both over each of `textUnders` (the unders, under Glas also over the glass
     * cards at their worst). Text wins (ADR-0124 decision 3): where not even white (dark) or black
     * (light) reads 4.5:1 on the level at its full standoff — a light paper in dark mode under the
     * counted card overlay —, the level gives up standoff towards what lies beneath until it does.
     */
    const level = (
        unders: readonly string[],
        resting: readonly string[],
        textUnders: readonly TextGround[],
        textResting: readonly TextGround[],
    ): RaisedLevel => {
        const standingOff = (
            share: number,
        ): { rest: string; over: string; drawn: string[]; textDrawn: TextGround[]; shown: TextGround[] } => {
            const rest = raise(
                unders.map(under => ({ under, against: under })),
                MIN_RAISED_CONTRAST ** share,
            );
            const over = raise(
                unders.map(under => ({ under, against: drawnOver(under, rest) })),
                MIN_RAISED_HOVER_CONTRAST ** share,
            );
            const drawnOn = (beneath: readonly string[]): string[] =>
                beneath.flatMap(under => [drawnOver(under, rest), drawnOver(under, over)]);
            return {
                rest,
                over,
                drawn: drawnOn(unders),
                textDrawn: groundsOver(textUnders, under => drawnOn([under])),
                // One pointer: the level hovered lies over what beneath rests.
                shown: [...drawnGrounds(textUnders, rest), ...drawnGrounds(textResting, over)],
            };
        };
        const reads = (grounds: readonly TextGround[]): boolean => readsOn(extreme, grounds);
        let built = standingOff(1);
        for (let step = 1; !reads(built.shown) && step * STANDOFF_STEP < 1; step++) {
            built = standingOff(1 - step * STANDOFF_STEP);
        }
        const { rest, over, drawn, textDrawn } = built;
        return {
            surface: rest,
            hover: over,
            label: readableOnGrounds(textDrawn, fullHue),
            line: readableOnAll(drawn, lineOnCards, MIN_LINE_CONTRAST),
        };
    };
    const first = level(cards, cards, textCards, textCards);
    // The second level over the first at rest and hovered: it stands off the first in either state.
    const second = level(
        backdropsOf(cards, { first }, 'first'),
        cards.map(card => drawnOver(card, first.surface)),
        groundsOver(textCards, card => backdropsOf([card], { first }, 'first')),
        drawnGrounds(textCards, first.surface),
    );

    return {
        line,
        tick: quiet(MIN_GRAPHIC_CONTRAST, painted),
        label: readableOnGrounds(beneath, fullHue),
        surface,
        hover,
        raised: { first, second },
        hairline: raise(
            cards.map(card => ({ under: card, against: card })),
            MIN_HAIRLINE_CONTRAST,
        ),
    };
});

/**
 * Every opaque surface a level of the Erhöhte Fläche shows in the theme, over every card, at rest
 * and hovered ({@link backdropsOf}): what a colour drawn on that level is checked against — a text
 * over every card a text stands on (`textCards`).
 */
export function raisedBackdrops(theme: Theme, level: RaisedLevelName): string[] {
    return backdropsOf(groundOf(theme).cards, neutralColors(theme).raised, level);
}

/** {@link raisedBackdrops} over every card a text stands on (`textCards`), each with the contrast a text must hold there. */
export function raisedTextBackdrops(theme: Theme, level: RaisedLevelName): TextGround[] {
    const { raised } = neutralColors(theme);
    return groundsOver(groundOf(theme).textCards, card => backdropsOf([card], raised, level));
}
