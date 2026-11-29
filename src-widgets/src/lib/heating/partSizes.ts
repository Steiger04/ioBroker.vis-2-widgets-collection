/**
 * The design measures of the heating family's shared parts — the Kartenkopf (ADR-0123) and the pill
 * row — their sizes at a factor (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“) and the family's
 * estimate of a text's width.
 *
 * @module lib/heating/partSizes
 * @remarks
 * A type's plan hands each part its sizes: the Kartenkopf at the damped factor of the Maßstab, the
 * pills at the Maßstab (`lib/heating/scaleRule`). The parts set no size of their own. Measures named
 * `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { scaled } from './scaleRule';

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

/** The pill row's sizes. */
export type PillSizes = { readonly [Key in keyof typeof PILL_DESIGN]: number };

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
