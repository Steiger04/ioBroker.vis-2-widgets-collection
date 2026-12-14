/**
 * The tinted surface of a palette colour: a surface in a translucent tint of that colour with its text
 * stepped until it reads (ADR-0124 decision 3, Nachtrag 2026-12-05 „the tint leaves, not the tone
 * module“).
 *
 * @module widgets/families/shared/tintedSurface
 * @remarks
 * Input is the theme, the palette colour and the level of the Erhöhte Fläche the surface lies on;
 * output is surface and text. A family names which palette colour means what; nothing here knows a
 * tone, a state or a Meldung. The sign that goes with a tinted Meldung is the warning triangle
 * (`widgets/families/shared/WarningTriangle`), in the colour the family gives it.
 *
 * - **On the widget's card:** the colour at alpha 0.16 (dark) / 0.10 (light) on the paper, opaque; the
 *   text is the colour, lightened on a dark surface and darkened on a light one in small steps until it
 *   reaches 4.5:1 — at the end of the steps it is white or black, so every theme colour stays readable.
 * - **On a level of the Erhöhte Fläche** (`widgets/families/shared/neutralColors`): mixed over that level, not
 *   against the paper — a translucent tint at the same alpha that never sinks below the level
 *   ({@link tintsOver}), its text stepped until 4.5:1 on the tint and on the bare level, at rest and
 *   hovered over every card. Where the tint leaves no text 4.5:1, the tint colour steps back towards the
 *   level ({@link stepBackUntilReadable}).
 *
 * The start values of the tint ({@link TINT_ALPHA}), the tints over a level and the step back are also
 * what a family builds shades of its own from, where the surface alone is not enough (a hover a step
 * stronger, a line beside the surface). Contrast, stepping and text
 * under the Flächenmaterial Glas are those of `widgets/families/shared/colorStepping`.
 * Pure and component-free, derived once per theme object; never throws on an unreadable theme colour.
 */

import { darken, lighten } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import {
    CONTRAST_STEP,
    MIN_CONTRAST,
    colorOf,
    drawnGrounds,
    drawnOver,
    groundOf,
    luminanceOrZero,
    oncePerTheme,
    readableOnAll,
    readableOnGrounds,
    readsOn,
    rgbOf,
} from './colorStepping';
import { raisedBackdrops, raisedTextBackdrops, type RaisedLevelName } from './neutralColors';

/** Alpha of the tint on the paper, per mode (start values of the design). */
export const TINT_ALPHA = { dark: 0.16, light: 0.1 } as const;

/** The colours of a tinted surface. */
export interface TintedSurface {
    /** Surface colour: opaque on the widget's card, translucent on a level of the Erhöhte Fläche (laid over the level). */
    surface: string;
    /** Opaque text colour, at least 4.5:1 on `surface`. */
    text: string;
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
export function tintsOver(
    color: string,
    alphas: readonly number[],
    backdrops: readonly string[],
    lighter: boolean,
): string[] {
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
export function stepBackUntilReadable<T extends { reads: boolean }>(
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
 * The tinted surface of a palette colour in the given theme.
 *
 * On the widget's card the colour is mixed against the paper, opaque. On a level of the Erhöhte
 * Fläche it is mixed over that level instead (ADR-0124 Nachtrag 2026-11-29 design review: a shade
 * stepped on the paper is stepped against the surface it lies on): a translucent tint at the same
 * alpha that never sinks below the level ({@link tintsOver}), its text stepped until 4.5:1 on the tint
 * and on the bare level, at rest and hovered over every card.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param color - The palette colour (e.g. `theme.palette.error.main`); an unreadable one takes the
 * theme's text colour.
 * @param on - The level of the Erhöhte Fläche the surface lies on; none on the widget's card.
 * @returns Surface (opaque on the card, translucent on a level) and text with at least 4.5:1 on it.
 */
export const tintedSurface = oncePerTheme(
    (theme: Theme, color: string | undefined, on?: RaisedLevelName): TintedSurface => {
        const { mode, fallback, base } = groundOf(theme);
        const slot = colorOf(color, fallback.text);

        if (on) {
            const backdrops = raisedBackdrops(theme, on);
            const textBackdrops = raisedTextBackdrops(theme, on);
            const slotOnPaper = drawnOver(base, slot);
            const lighter = mode === 'dark';
            /** The tint of a colour over the level, and the text stepped until 4.5:1 on it and the bare level. */
            const tintOf = (candidate: string): TintedSurface & { reads: boolean } => {
                const [surface] = tintsOver(candidate, [TINT_ALPHA[mode]], backdrops, lighter);
                const shown = [...drawnGrounds(textBackdrops, surface), ...textBackdrops];
                const text = readableOnGrounds(shown, slotOnPaper);
                return { surface, text, reads: readsOn(text, shown) };
            };
            // On a level that leaves its text little room (a light paper in dark mode), the tint can lie so far
            // towards the text that not even white (black) reads on it: the tint colour steps back towards
            // the level until the text reads — still on the mode's side of the level (tintsOver), ADR-0124
            // decision 3.
            return stepBackUntilReadable(slotOnPaper, lighter, tintOf);
        }
        const surface = drawnOver(base, slot, TINT_ALPHA[mode]);
        return { surface, text: readableOnAll([surface], drawnOver(surface, slot), MIN_CONTRAST) };
    },
);
