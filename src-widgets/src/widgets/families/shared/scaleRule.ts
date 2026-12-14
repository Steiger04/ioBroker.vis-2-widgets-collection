/**
 * The Maßstab rule (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“): one
 * continuous factor relative to the design by which an arrangement draws its parts.
 *
 * @module widgets/families/shared/scaleRule
 * @remarks
 * A type's plan computes the Maßstab of an arrangement from the room its box gives and draws every
 * part by it; head and hint lines follow damped (Nr. 1). The bounds (Nr. 2): at most 2.0 unless the type
 * names another upper bound or none (Nachtrag 2026-12-04), at least the Maßstab at which ± keep 40 px
 * — or the least control edge the type names (Nachtrag 2026-12-07) — and no text falls below 11 px;
 * below it the type takes a smaller arrangement. Sizes in px and in the
 * theme's spacing units scale alike, so theme typography and spacing stay the basis. Pure; no component.
 */

/**
 * The Maßstab's bounds: the largest factor unless a type names its own, the least ± edge and the least
 * text in px (Nr. 2).
 */
export const SCALE_BOUNDS = { max: 2, minControl: 40, minText: 11 } as const;

/**
 * The damped factor at Maßstab 2.0 (Nr. 1: „roughly 1.3“). The curve is a power law through it:
 * each doubling of the Maßstab multiplies the head by this, each halving divides it.
 */
const HEAD_AT_DOUBLE = 1.3;

/** The exponent of the damped curve: 2^HEAD_EXPONENT = HEAD_AT_DOUBLE. */
const HEAD_EXPONENT = Math.log(HEAD_AT_DOUBLE) / Math.log(2);

/**
 * The factor of head and hint lines at a Maßstab: damped, so neighbouring widgets
 * keep similar names (1 at the design, 1.3 at 2.0).
 *
 * @param scale - The arrangement's Maßstab.
 * @returns The damped factor.
 */
export const headScale = (scale: number): number => scale ** HEAD_EXPONENT;

/** What bounds a design from below: its ± edges and its text sizes at the design, in px. */
export interface ScaleNeeds {
    readonly controls: readonly number[];
    /** The texts that follow the Maßstab in full. */
    readonly texts: readonly number[];
    /** The texts that follow it damped (`headScale`): head and hint lines. */
    readonly damped?: readonly number[];
}

/**
 * The least Maßstab a design may draw at: its smallest ± keeps the least control edge, each text — in
 * full or damped — {@link SCALE_BOUNDS.minText}.
 *
 * @param needs - The design's ± edges, the text sizes that follow the Maßstab in full and those that
 *   follow it damped (they reach 11 px only at a smaller Maßstab).
 * @param minControl - The type's least control edge in px (ADR-0122 Nachtrag 2026-12-07, the types one
 *   operates: e.g. 44 px for steps). Left out: {@link SCALE_BOUNDS.minControl}. One edge holds for all of
 *   `needs.controls`; controls with different least edges are asked one call each, the largest Maßstab
 *   wins.
 * @returns The least Maßstab; above 1 only for a design that breaks the bounds itself.
 */
export function leastScale(needs: ScaleNeeds, minControl: number = SCALE_BOUNDS.minControl): number {
    const least = (sizes: readonly number[], bound: number): number => (sizes.length ? bound / Math.min(...sizes) : 0);
    const damped = least(needs.damped ?? [], SCALE_BOUNDS.minText);
    return Math.max(
        least(needs.controls, minControl),
        least(needs.texts, SCALE_BOUNDS.minText),
        // The Maßstab whose damped factor reaches the bound: the inverse of `headScale`.
        damped ** (1 / HEAD_EXPONENT),
    );
}

/**
 * Design measures at a factor: every measure — px or spacing units — times the factor.
 *
 * @param design - The design's measures.
 * @param factor - The Maßstab, or the damped factor.
 * @returns The measures at the factor.
 */
export function scaled<Measures extends Readonly<Record<string, number>>>(
    design: Measures,
    factor: number,
): { readonly [Key in keyof Measures]: number } {
    return Object.fromEntries(Object.entries(design).map(([key, value]) => [key, value * factor])) as {
        readonly [Key in keyof Measures]: number;
    };
}

/** The step the Maßstab is found in: a thousandth, so the plans stay stable across tiny box changes. */
const SCALE_STEP = 1000;

/**
 * Where the search for the Maßstab ends without an upper bound: beyond any screen (11 px of text are
 * 11000 px there), so only a part that does not grow with the Maßstab gets this far.
 */
const SEARCH_END = 1000;

/**
 * The largest Maßstab up to the upper bound at which an arrangement fits its box — the arrangement
 * takes the room its box gives (Nr. 1). The type names the fit: whether its parts at a Maßstab fit the
 * box; it must hold for every smaller Maßstab once it holds for one.
 *
 * @param fits - Whether the arrangement's parts at a Maßstab fit its box.
 * @param max - The type's upper bound; `Infinity`: none, the box alone bounds the Maßstab. Left out:
 *   {@link SCALE_BOUNDS.max}.
 * @returns The Maßstab as a factor, rounded down to a thousandth; 0 when not even the smallest fits. The type
 *   compares it with its least Maßstab ({@link leastScale}) to decide whether the arrangement holds.
 */
export function fittingScale(fits: (scale: number) => boolean, max: number = SCALE_BOUNDS.max): number {
    const top = Math.round(Math.min(max, SEARCH_END) * SCALE_STEP);
    let low = 0;
    let high = Math.min(top, SCALE_BOUNDS.max * SCALE_STEP);
    while (fits(high / SCALE_STEP)) {
        if (high === top) {
            return top / SCALE_STEP;
        }
        low = high;
        high = Math.min(top, 2 * high);
    }
    // `low` fits (or is 0), `high` does not.
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (fits(middle / SCALE_STEP)) {
            low = middle;
        } else {
            high = middle;
        }
    }
    return low / SCALE_STEP;
}
