/**
 * The pill row's design measures and its sizes at a factor (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“).
 *
 * @module widgets/families/shared/pillSizes
 * @remarks
 * A type's plan hands the row its sizes at the Maßstab (`widgets/families/shared/scaleRule`); the row sets no
 * size of its own. Measures named `…Units` are in the theme's spacing units, the others in px. Pure;
 * no component.
 */
import { scaled } from './scaleRule';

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
 * The pill row's sizes at a factor.
 *
 * @param factor - The Maßstab.
 * @returns The sizes.
 */
export const pillSizes = (factor: number): PillSizes => scaled(PILL_DESIGN, factor);
