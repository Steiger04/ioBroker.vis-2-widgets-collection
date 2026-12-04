/**
 * Heating tones: the one place that turns a Tönung into colours (ADR-0124).
 *
 * @module lib/heating/tones
 * @remarks
 * Chip, status sign and hint line name only the tone; which palette slot, which mode and which
 * contrast step stay in here. Source is the resolved collection theme's palette only (cascade
 * Theme Studio → vis-2 theme → MUI default, ADR-0004/ADR-0078): Störung and Hinweis take `error`
 * (Meldungsfarbe), kühl `info`, neutral and heizt the secondary text colour, all on the paper —
 * heizt is a neutral capsule, set apart from neutral by its shape (the chip draws neutral without a
 * capsule), and `warning` is read nowhere (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the
 * family“). No theme key, no colour field, nothing in widget data.
 *
 * - **Capsule** (heizt): stepped like the Erhöhte Fläche — a translucent tint of the slot colour whose
 *   alpha is raised until, over every surface the chip may lie on, it stands 1.3:1 off it; its text
 *   4.5:1 on it. On a level, where the two cannot both hold in a dark theme (the second level; with a
 *   light paper the first already), the text wins and the capsule takes the tint below.
 *
 * - **Filled** (Störung): the slot colour as surface, black or white text, whichever contrasts more.
 * - **Tinted** (Hinweis, kühl, neutral): the slot colour at alpha 0.16 (dark) / 0.10
 *   (light) on the paper; the text is the slot colour, lightened on a dark surface and darkened
 *   on a light one in small steps until it reaches 4.5:1 — at the end of the steps it is white
 *   or black, so every theme colour stays readable.
 *
 * The **Bedienakzent** (ADR-0124 Nachtrag 2026-11-27) is built the same way from the theme's
 * primary colour: what a user sets or chooses — the set-point ring, the lit pill, the ± keys, the
 * Kartenkopf symbol — takes it, never a tone, so it reads the same in every state. The arc takes
 * the primary itself, stepped until 3:1 on the paper (a graphical object); surfaces take its tint,
 * the hover a step stronger; a sign or text on them is stepped until 4.5:1 on both.
 *
 * Both build on the **Neutralstufe** and its **Erhöhte Fläche** (`lib/widgetFamily/neutralColors`): a
 * Tönung or the Bedienakzent lying on a level is mixed over that level, not against the paper
 * (`toneColors` / `accentColors` with the level); where its tint leaves no text 4.5:1, the tint
 * colour steps back towards the level.
 *
 * Every other returned colour is opaque, so the contrast holds whatever lies beneath the surface —
 * except the capsule and the tints of a tone or the accent on a level (checked against every card, or
 * the level over every card). Contrast, stepping and text under the Flächenmaterial Glas are those of
 * the shared layer (`lib/widgetFamily/colorStepping`).
 * Pure and component-free, each derivation computed once per theme object; never throws on an
 * unreadable theme colour.
 */

import { darken, lighten } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import { channelsOf } from '../helper/colorDerivation';
import { translucentMix } from '../theme/contrast';
import {
    CONTRAST_STEP,
    MIN_CONTRAST,
    MIN_GRAPHIC_CONTRAST,
    blackOrWhite,
    colorOf,
    contrastOrNone,
    drawnGrounds,
    drawnOver,
    groundOf,
    groundsOver,
    luminanceOrZero,
    memo,
    raisedTint,
    readableOnAll,
    readableOnGrounds,
    readsOn,
    rgbOf,
    type TextGround,
} from '../widgetFamily/colorStepping';
import {
    HOVER_TINT_FACTOR,
    MIN_RAISED_CONTRAST,
    neutralColors,
    raisedBackdrops,
    raisedTextBackdrops,
    type RaisedLevelName,
} from '../widgetFamily/neutralColors';

/** The five tones of the heating family. */
export type HeatingTone = 'neutral' | 'heizt' | 'kühl' | 'störung' | 'hinweis';

/** Every tone, in display order. */
export const HEATING_TONES: readonly HeatingTone[] = ['neutral', 'heizt', 'kühl', 'störung', 'hinweis'];

/** The colours of one tone. */
export interface ToneColors {
    /**
     * Surface colour (chip, hint line, filled sign): opaque on the widget's card and for a filled
     * Störung, translucent on a level of the Erhöhte Fläche (laid over the level) and for the capsule of
     * heizt everywhere (laid over the card or the level).
     */
    surface: string;
    /** Opaque text colour, at least 4.5:1 on `surface`. */
    text: string;
    /** The sign the tone carries: the warning triangle for a Meldung (Störung, Hinweis). */
    mark: 'triangle' | null;
}

/** Alpha of the tint on the paper, per mode (start values of the design). */
const TINT_ALPHA = { dark: 0.16, light: 0.1 } as const;

/**
 * The opaque surfaces a level of the Erhöhte Fläche shows at rest over every card a text stands on (`textCards`): beneath a part on
 * it while the pointer hovers that part — one pointer hovers one thing, a part raised above the entry
 * card's tap surface takes the pointer from the card (`lib/heating/EntrySurface`).
 */
function restingBackdrops(theme: Theme, level: RaisedLevelName): TextGround[] {
    const { raised } = neutralColors(theme);
    return groundsOver(groundOf(theme).textCards, card => {
        const first = drawnOver(card, raised.first.surface);
        return [level === 'first' ? first : drawnOver(first, raised.second.surface)];
    });
}

/**
 * The colour lightened (dark surface) or darkened (light surface) in small steps until it
 * reaches `minContrast` on `surface`. The last step is white or black.
 */
function readableOn(surface: string, color: string, minContrast = MIN_CONTRAST): string {
    const towardsWhite = blackOrWhite(surface) === '#fff';
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const candidate = towardsWhite ? lighten(color, coefficient) : darken(color, coefficient);
        if (contrastOrNone(candidate, surface) >= minContrast) {
            return candidate;
        }
    }
    return blackOrWhite(surface);
}

/** The palette slot colour a tone derives from. */
function slotOf(theme: Theme, tone: HeatingTone): unknown {
    switch (tone) {
        case 'störung':
        case 'hinweis':
            return theme.palette.error?.main;
        case 'kühl':
            return theme.palette.info?.main;
        // heizt is a neutral capsule: no hue of its own, set apart from neutral by its capsule only
        // (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the family“).
        case 'heizt':
        case 'neutral':
            return theme.palette.text?.secondary;
    }
}

/**
 * The tint a part lays over a translucent surface while hovered, so both together give `hover`: a
 * resting part inside the operating-mode segment over the frame's faint surface (`lib/heating/Segment`),
 * on which the Neutralstufe's label keeps 4.5:1 — the hover laid on the surface as it is would stack
 * to a stronger tint (down to 4.0:1 in a dark preset). Both are translucent tints of one colour, so
 * the rest is `1 − (1 − hover) / (1 − surface)`.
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

/**
 * Tints of `color` at `alphas` to lay over a level of the Erhöhte Fläche: the colour itself where every
 * tint, drawn over every surface the level shows, lies on the mode's side of it (lighter in dark mode,
 * darker in light mode), else lightened or darkened in small steps until it does — a tint never sinks
 * below the level it lies on. White or black at the end of the steps.
 *
 * @param color - The opaque colour to tint with.
 * @param alphas - One alpha per tint (rest, hover).
 * @param backdrops - Every opaque surface the level shows ({@link raisedBackdrops}).
 * @param lighter - Dark mode: the tints lie lighter; light mode: darker.
 * @returns The translucent tints, one per alpha.
 */
function tintsOver(color: string, alphas: readonly number[], backdrops: readonly string[], lighter: boolean): string[] {
    const tintsOf = (candidate: string): string[] => {
        const [r, g, b] = rgbOf(candidate).map(channel => Math.round(channel));
        return alphas.map(alpha => `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 1000) / 1000})`);
    };
    const onSide = (tints: readonly string[]): boolean =>
        tints.every(tint =>
            backdrops.every(backdrop => {
                const difference = luminanceOrZero(drawnOver(backdrop, tint)) - luminanceOrZero(backdrop);
                return lighter ? difference > 0 : difference < 0;
            }),
        );
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const tints = tintsOf(lighter ? lighten(color, coefficient) : darken(color, coefficient));
        if (onSide(tints)) {
            return tints;
        }
    }
    return tintsOf(lighter ? '#fff' : '#000');
}

/**
 * Steps a tint colour back towards the level until the colours built from it read (ADR-0124
 * decision 3): darker in dark mode, lighter in light mode — the tints stay on the mode's side of the
 * level ({@link tintsOver}). Where no step reads, the colours of the unstepped colour.
 *
 * @param color - The opaque colour the tints start from.
 * @param lighter - Dark mode (the tints lie lighter than the level).
 * @param build - The colours a candidate builds, and whether they read.
 * @returns The colours of the first candidate that reads.
 */
function stepBackUntilReadable<T extends { reads: boolean }>(
    color: string,
    lighter: boolean,
    build: (candidate: string) => T,
): Omit<T, 'reads'> {
    let unstepped: Omit<T, 'reads'> | undefined;
    for (let step = 0; step * CONTRAST_STEP < 1; step++) {
        const coefficient = step * CONTRAST_STEP;
        const { reads, ...built } = build(lighter ? darken(color, coefficient) : lighten(color, coefficient));
        if (reads) {
            return built;
        }
        unstepped ??= built;
    }
    return unstepped!;
}

/**
 * Two translucent tints laid one over the other, as one translucent colour: drawn over any surface it
 * gives what `upper` over `lower` over that surface gives — mixed by the Kontrastprüfung
 * (`translucentMix`, source-over). For a part that is
 * itself a level of the Erhöhte Fläche and tinted on top of it — the selected zone button: the
 * Bedienakzent laid over the first level (`accentColors(theme, 'first')`).
 *
 * @param lower - The tint beneath (a level's surface).
 * @param upper - The tint on top.
 * @returns One translucent colour.
 */
export function stackedTint(lower: string, upper: string): string {
    return translucentMix(upper, lower) ?? upper;
}

/**
 * The colours of a tone in the given theme.
 *
 * On the widget's card a tinted tone mixes its slot colour against the paper, opaque. On a level of
 * the Erhöhte Fläche (a chip in an entry card's Kartenkopf, its Hinweiszeile) it is mixed over that
 * level instead (ADR-0124 Nachtrag 2026-11-29 design review: a shade stepped on the paper is stepped
 * against the surface it lies on): a translucent tint at the same alpha that never sinks below the
 * level ({@link tintsOver}), its text stepped until 4.5:1 on the tint and on the bare level, at rest
 * and hovered over every card. A filled Störung stays opaque everywhere. The capsule of heizt is
 * stepped like the Erhöhte Fläche ({@link raisedTint}): translucent, 1.3:1 off every surface it may lie
 * on (every card, or the level at rest and hovered over every card), its text 4.5:1 on it.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param tone - The tone the chip, dot or hint line names.
 * @param on - The level of the Erhöhte Fläche the tone lies on; none on the widget's card.
 * @returns Surface (opaque on the card or filled, translucent on a level), text with at least 4.5:1 on
 * it, and the sign.
 */
export function toneColors(theme: Theme, tone: HeatingTone, on?: RaisedLevelName): ToneColors {
    return memo(theme, `tone:${tone}:${on ?? 'card'}`, () => {
        const { mode, fallback, base, cards, textCards } = groundOf(theme);
        const slot = colorOf(slotOf(theme, tone), fallback.text);
        const mark = tone === 'störung' || tone === 'hinweis' ? 'triangle' : null;

        if (tone === 'störung') {
            const surface = drawnOver(base, slot);
            return { surface, text: blackOrWhite(surface), mark };
        }
        if (tone === 'heizt') {
            // A neutral capsule stands off as clearly as the Erhöhte Fläche: its tint stepped until 1.3:1
            // against every surface it may lie on (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the
            // family“).
            const unders = on ? raisedBackdrops(theme, on) : cards;
            const textUnders = on ? raisedTextBackdrops(theme, on) : textCards;
            const slotOnPaper = drawnOver(base, slot);
            const surface = raisedTint(
                rgbOf(slotOnPaper),
                unders.map(under => ({ under, against: under })),
                MIN_RAISED_CONTRAST,
                mode === 'dark',
            );
            const drawn = unders.map(under => drawnOver(under, surface));
            const textDrawn = drawnGrounds(textUnders, surface);
            const text = readableOnGrounds(textDrawn, slotOnPaper);
            // On a level of a dark theme the stepped capsule can lie so light that no text reaches 4.5:1 on
            // it over every surface beneath, or it reaches its standoff only as a tint no text reads on (the
            // second level; with a light paper the first already); there the text wins and the capsule takes
            // the tint every tone takes on a level (below), ADR-0124 decision 3.
            const holds =
                drawn.every((capsule, index) => contrastOrNone(capsule, unders[index]) >= MIN_RAISED_CONTRAST) &&
                readsOn(text, textDrawn);
            if (!on || holds) {
                return { surface, text, mark };
            }
        }
        if (on) {
            const backdrops = raisedBackdrops(theme, on);
            const textBackdrops = raisedTextBackdrops(theme, on);
            const slotOnPaper = drawnOver(base, slot);
            const lighter = mode === 'dark';
            /** The tint of a colour over the level, and the text stepped until 4.5:1 on it and the bare level. */
            const toneOf = (color: string): ToneColors & { reads: boolean } => {
                const [surface] = tintsOver(color, [TINT_ALPHA[mode]], backdrops, lighter);
                const shown = [...drawnGrounds(textBackdrops, surface), ...textBackdrops];
                const text = readableOnGrounds(shown, slotOnPaper);
                return { surface, text, mark, reads: readsOn(text, shown) };
            };
            // On a level that leaves its text little room (a light paper in dark mode), the tint can lie so far
            // towards the text that not even white (black) reads on it: the tint colour steps back towards
            // the level until the text reads — still on the mode's side of the level (tintsOver), ADR-0124
            // decision 3.
            return stepBackUntilReadable(slotOnPaper, lighter, toneOf);
        }
        const surface = drawnOver(base, slot, TINT_ALPHA[mode]);
        const slotOnSurface = drawnOver(surface, slot);
        return { surface, text: readableOn(surface, slotOnSurface), mark };
    });
}

/** The colours of the Bedienakzent. */
export interface AccentColors {
    /** Opaque line colour for the ring's arc and handle, at least 3:1 on the paper (on a level: on the level). */
    line: string;
    /**
     * Tinted surface: the lit pill, the ± keys, the ring's track, the Kartenkopf symbol. Opaque on the
     * widget's card; on a level of the Erhöhte Fläche translucent, laid over the level.
     */
    surface: string;
    /** Hover surface, a step stronger than {@link AccentColors.surface}; opaque or translucent like it. */
    hover: string;
    /** Opaque sign and text colour on the surface, at least 4.5:1 on the surface and its hover. */
    text: string;
}

/**
 * The colours of the Bedienakzent in the given theme: the theme's primary colour in the shades of a
 * Tönung (ADR-0124 Nachtrag 2026-11-27).
 *
 * On a level of the Erhöhte Fläche (the round ± on the detail bar, the selected zone button through
 * {@link stackedTint}) the surfaces are mixed over that level, not against the paper (ADR-0124
 * Nachtrag 2026-11-29 design review): translucent tints at the same alphas that never sink below the
 * level ({@link tintsOver}); text stepped until 4.5:1 on both, the line until 3:1 on the level, over
 * every card — the resting surface over the level at rest and hovered, the hovered one over the level
 * at rest (one pointer hovers one thing). Where no text reaches 4.5:1 on a tint (a pale primary in
 * dark mode), the tint colour steps back towards the level until one does (ADR-0124 decision 3).
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param on - The level of the Erhöhte Fläche the accent lies on; none on the widget's card.
 * @returns Line, surface, hover and text colours (surface and hover translucent on a level).
 */
export function accentColors(theme: Theme, on?: RaisedLevelName): AccentColors {
    return memo(theme, `accent:${on ?? 'card'}`, () => {
        const { mode, fallback, base, cards } = groundOf(theme);
        const paper = cards[0];
        const primary = colorOf(theme.palette.primary?.main, fallback.primary);
        const primaryOnPaper = drawnOver(base, primary);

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
        const surface = drawnOver(base, primary, TINT_ALPHA[mode]);
        const hover = drawnOver(base, primary, TINT_ALPHA[mode] * HOVER_TINT_FACTOR);
        // A sign readable on the stronger hover tint reads on the rest tint as well; checked by test.
        const onHover = readableOn(hover, primaryOnPaper);
        const text = contrastOrNone(onHover, surface) >= MIN_CONTRAST ? onHover : readableOn(surface, onHover);
        return { line: readableOn(paper, primaryOnPaper, MIN_GRAPHIC_CONTRAST), surface, hover, text };
    });
}

/**
 * A bare sign in the Bedienakzent — no accent surface of its own — on a level of the Erhöhte Fläche
 * (ADR-0124 Nachtrag 2026-11-29 design review: − and + of the Stepper-Leiste). The accent text is
 * stepped against its own tint only; on a level it lies on that level's surface instead. So the
 * primary on the paper is stepped (lightened in dark mode, darkened in light mode) until it reaches
 * 4.5:1 on the level at rest and hovered (the area around the sign under the pointer), over every
 * card. On the second level the first lies beneath at rest, or hovered while the pointer lies on the
 * bar's middle — then the sign's area rests: one pointer hovers one of them.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param level - The level the sign lies on.
 * @returns The opaque sign colour.
 */
export function accentOnRaised(theme: Theme, level: RaisedLevelName): string {
    return memo(theme, `accentOnRaised:${level}`, () => {
        const { fallback, base } = groundOf(theme);
        const primaryOnPaper = drawnOver(base, colorOf(theme.palette.primary?.main, fallback.primary));
        return readableOnGrounds(raisedTextBackdrops(theme, level), primaryOnPaper);
    });
}
