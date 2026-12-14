/**
 * Heating tones: the one place that turns a Tönung into colours (ADR-0124).
 *
 * @module widgets/families/heating/shared/tones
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
 * - **Tinted** (Hinweis, kühl, neutral): the shared tinted surface of the slot colour
 *   (`widgets/families/shared/tintedSurface`, ADR-0124 Nachtrag 2026-12-05 „the tint leaves, not the tone
 *   module“): alpha 0.16 (dark) / 0.10 (light) on the paper, its text stepped until 4.5:1.
 *
 * The **Bedienakzent** (ADR-0124 Nachtrag 2026-11-27) — what a user sets or chooses: the set-point
 * ring, the lit pill, the ± keys, the Kartenkopf symbol — is built the same way from the theme's
 * primary colour and lives in the shared layer (`widgets/families/shared/accentColors`, ADR-0124 Nachtrag
 * 2026-12-07 „the Bedienakzent leaves too“).
 *
 * The tones build on the **Neutralstufe** and its **Erhöhte Fläche** (`widgets/families/shared/neutralColors`):
 * a Tönung lying on a level is mixed over that level, not against the paper (`toneColors` with the
 * level); where its tint leaves no text 4.5:1, the tint colour steps back towards the level.
 *
 * The free-standing warning triangle (`widgets/families/shared/WarningTriangle`) takes its colour per Meldung
 * from here ({@link messageSignColor}).
 *
 * Every other returned colour is opaque, so the contrast holds whatever lies beneath the surface —
 * except the capsule and the tints of a tone on a level (checked against every card, or
 * the level over every card). Contrast, stepping and text under the Flächenmaterial Glas are those of
 * the shared layer (`widgets/families/shared/colorStepping`).
 * Pure and component-free, each derivation computed once per theme object; never throws on an
 * unreadable theme colour.
 */

import type { Theme } from '@mui/material/styles';

import { translucentMix } from '@/core/theme/contrast';
import {
    blackOrWhite,
    colorOf,
    contrastOrNone,
    drawnGrounds,
    drawnOver,
    groundOf,
    oncePerTheme,
    raisedTint,
    readableOnGrounds,
    readsOn,
    rgbOf,
} from '@/widgets/families/shared/colorStepping';
import {
    MIN_RAISED_CONTRAST,
    raisedBackdrops,
    raisedTextBackdrops,
    type RaisedLevelName,
} from '@/widgets/families/shared/neutralColors';
import { tintedSurface } from '@/widgets/families/shared/tintedSurface';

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
 * A tinted tone is the shared tinted surface of its slot colour ({@link tintedSurface}): on the
 * widget's card mixed against the paper, opaque; on a level of the Erhöhte Fläche (a chip in an entry
 * card's Kartenkopf, its Hinweiszeile) mixed over that level, translucent, its text stepped until 4.5:1
 * on the tint and on the bare level, at rest and hovered over every card. A filled Störung stays
 * opaque everywhere. The capsule of heizt is
 * stepped like the Erhöhte Fläche ({@link raisedTint}): translucent, 1.3:1 off every surface it may lie
 * on (every card, or the level at rest and hovered over every card), its text 4.5:1 on it.
 *
 * @param theme - The resolved collection theme (`useCollectionTheme`).
 * @param tone - The tone the chip, dot or hint line names.
 * @param on - The level of the Erhöhte Fläche the tone lies on; none on the widget's card.
 * @returns Surface (opaque on the card or filled, translucent on a level), text with at least 4.5:1 on
 * it, and the sign.
 */
export const toneColors = oncePerTheme((theme: Theme, tone: HeatingTone, on?: RaisedLevelName): ToneColors => {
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
    // Hinweis, kühl, neutral (and heizt on a level where its capsule does not hold): the shared
    // tinted surface of the slot colour (ADR-0124 Nachtrag 2026-12-05 „the tint leaves, not the tone module“).
    return { ...tintedSurface(theme, slot, on), mark };
});

/**
 * The colour of a free-standing warning triangle (`widgets/families/shared/WarningTriangle`): a Störung
 * filled, a Hinweis tinted (ADR-0124 Nr. 4). Inside a chip the triangle takes the chip's text colour
 * (`currentColor`) instead.
 *
 * @param theme - The resolved collection theme.
 * @param message - The Meldung.
 * @param on - The level of the Erhöhte Fläche the triangle lies on (a zone button, a compact entry
 * card); none on the widget's card. A Hinweis's sign colour is then stepped against that level.
 * @returns The opaque colour.
 */
export function messageSignColor(
    theme: Theme,
    message: Extract<HeatingTone, 'störung' | 'hinweis'>,
    on?: RaisedLevelName,
): string {
    const colors = toneColors(theme, message, on);
    return message === 'störung' ? colors.surface : colors.text;
}
