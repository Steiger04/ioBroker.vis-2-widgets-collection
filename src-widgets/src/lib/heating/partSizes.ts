/**
 * The design measures of the heating family's shared parts — the Kartenkopf (ADR-0123), the pill
 * row and the segment — their sizes at a factor (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“)
 * and the family's estimate of a text's width.
 *
 * @module lib/heating/partSizes
 * @remarks
 * A type's plan hands each part its sizes: the Kartenkopf at the damped factor of the Maßstab, the
 * pills and the segment at the Maßstab (`lib/widgetFamily/scaleRule`); the plan counts the segment's
 * width (`segmentWidth`). The parts set no size of their own. Measures named `…Units` are in the
 * theme's spacing units, the others in px. Pure; no component.
 */
import { scaled } from '../widgetFamily/scaleRule';

/** The Kartenkopf's design measures. */
export const KARTENKOPF_DESIGN = {
    /** The name line's font and its line (1.3 × the font). */
    name: 19,
    nameLine: 24.7,
    /** The second line's font. */
    second: 12.5,
    /** Between the name and the second line. */
    textGapUnits: 0.25,
    /** Between symbol, lines and chips in the row form. */
    rowGapUnits: 1.5,
    /** Between lines and chips in the stacked form. */
    stackGapUnits: 1.25,
    /** The type symbol's box and the symbol in it. */
    symbol: 44,
    icon: 22,
    /** The chip: height, font, gap between sign and text, inner padding, the Meldung's triangle. */
    chipHeight: 30,
    chipFont: 12.5,
    chipGap: 7,
    chipPadUnits: 1.5,
    chipMarkWidth: 9,
    chipMarkHeight: 8,
    /** Between two chips. */
    chipRowGapUnits: 1,
} as const;

/** The Kartenkopf's sizes. */
export type KartenkopfSizes = { readonly [Key in keyof typeof KARTENKOPF_DESIGN]: number };

/** The Kartenkopf's texts at the design, which follow the Maßstab damped: name, second line, chip. */
export const KARTENKOPF_DAMPED_TEXTS = [
    KARTENKOPF_DESIGN.name,
    KARTENKOPF_DESIGN.second,
    KARTENKOPF_DESIGN.chipFont,
] as const;

/**
 * The width a text takes per character and px of its font: the family's estimate of a text whose
 * content varies, with a reserve over the theme font's average.
 */
const GLYPH_EM = 0.6;

/**
 * The estimated width of a text.
 *
 * @param chars - Its characters.
 * @param font - Its font in px.
 * @returns The width in px.
 */
export const textWidth = (chars: number, font: number): number => chars * GLYPH_EM * font;

/** The pill row's design measures. */
export const PILL_DESIGN = {
    /** A pill's height and font. */
    height: 44,
    font: 13.5,
    /** Between label and detail. */
    gap: 7,
    /** A pill's inner padding. */
    padUnits: 1,
    radius: 14,
    /** Between two pills. */
    rowGapUnits: 1,
} as const;

/**
 * The least hit area of a Stepper-Leiste key in px (`lib/heating/StepperBar`; ADR-0124 Nachtrag
 * 2026-11-29 design review): the key takes the planned ± edge, but never less — at the Maßstäbe where
 * the edge falls below it, the key (and with it the bar) stays this large and the type's plan counts it.
 */
export const STEPPER_KEY_MIN = 44;

/** The pill row's sizes. */
export type PillSizes = { readonly [Key in keyof typeof PILL_DESIGN]: number };

/**
 * The segment's design measures (the design canvas; ADR-0124 Nachtrag 2026-11-29 design review): the
 * frame as high, as round and in the same font as a pill, its parts inside it.
 */
export const SEGMENT_DESIGN = {
    /** The frame's height (its line included), its radius and the parts' font: a pill's. */
    height: PILL_DESIGN.height,
    radius: PILL_DESIGN.radius,
    font: PILL_DESIGN.font,
    /** Inside the frame: its padding and the gap between two parts. */
    pad: 3,
    gap: 3,
    /** A part: its radius, its symbol, between symbol and word, its inner padding. */
    partRadius: 11,
    icon: 16,
    iconGap: 6,
    partPadUnits: 1,
} as const;

/** The segment's sizes. */
export type SegmentSizes = { readonly [Key in keyof typeof SEGMENT_DESIGN]: number };

/**
 * The characters of a segment part's word the width counts: the longest of the shipped words (Dutch
 * „Handmatig“); a longer word ends with an ellipsis.
 */
export const SEGMENT_WORD_CHARS = 9;

/** The segment frame's line in px on each side; it does not scale. */
const SEGMENT_LINE = 1;

/**
 * The width a segment needs: its parts in equal columns, each its symbol, the gap and its word with
 * the part's padding, the gaps between them, the frame's padding and its line.
 *
 * @param sizes - Its sizes.
 * @param parts - How many parts it shows.
 * @param spacing - The theme's spacing unit in px.
 * @returns The width in px; 0 without a part.
 */
export function segmentWidth(sizes: SegmentSizes, parts: number, spacing: number): number {
    if (parts <= 0) {
        return 0;
    }
    const part =
        2 * sizes.partPadUnits * spacing + sizes.icon + sizes.iconGap + textWidth(SEGMENT_WORD_CHARS, sizes.font);
    return parts * part + (parts - 1) * sizes.gap + 2 * (sizes.pad + SEGMENT_LINE);
}

/**
 * The Kartenkopf's sizes at a factor.
 *
 * @param factor - The damped factor of the Maßstab.
 * @returns The sizes.
 */
export const kartenkopfSizes = (factor: number): KartenkopfSizes => scaled(KARTENKOPF_DESIGN, factor);

/**
 * The pill row's sizes at a factor.
 *
 * @param factor - The Maßstab.
 * @returns The sizes.
 */
export const pillSizes = (factor: number): PillSizes => scaled(PILL_DESIGN, factor);

/**
 * The segment's sizes at a factor.
 *
 * @param factor - The Maßstab.
 * @returns The sizes.
 */
export const segmentSizes = (factor: number): SegmentSizes => scaled(SEGMENT_DESIGN, factor);
