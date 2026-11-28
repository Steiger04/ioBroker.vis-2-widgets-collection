/**
 * The design measures of the heating family's shared parts — the Kartenkopf (ADR-0123) and the pill
 * row — and their sizes at a factor (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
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
 * The width the Kartenkopf's chips take in a row: each its text, padding and a triangle's room,
 * with the gap between them.
 *
 * @param head - The Kartenkopf's sizes.
 * @param textWidths - The width of each chip's text in px, in order.
 * @param spacing - One spacing unit in px.
 * @returns The width in px; 0 without a chip.
 */
export const kartenkopfChipsWidth = (head: KartenkopfSizes, textWidths: readonly number[], spacing: number): number =>
    textWidths.reduce(
        (sum, text, index) =>
            sum +
            (index ? head.chipRowGapUnits * spacing : 0) +
            text +
            2 * head.chipPadUnits * spacing +
            head.chipMarkWidth +
            head.chipGap,
        0,
    );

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
