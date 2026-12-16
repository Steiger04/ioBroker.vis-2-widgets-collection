/**
 * The design measures of the heating family's own parts — the segment and the Stepper-Leiste's key — and the
 * segment's sizes at a factor (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“). The pill row's measures are
 * shared (`widgets/families/shared/pillSizes`); the segment takes a pill's height, radius and font.
 *
 * @module widgets/families/heating/shared/partSizes
 * @remarks
 * A type's plan hands the segment its sizes at the Maßstab (`widgets/families/shared/scaleRule`) and counts its
 * width (`segmentWidth`). The part sets no size of its own. Measures named `…Units` are in the
 * theme's spacing units, the others in px. Pure; no component.
 */
import { PILL_DESIGN } from '@/widgets/families/shared/pillSizes';
import { scaled } from '@/widgets/families/shared/scaleRule';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';

/**
 * The least hit area of a Stepper-Leiste key in px (`widgets/families/heating/shared/StepperBar`; ADR-0124 Nachtrag
 * 2026-11-29 design review): the key takes the planned ± edge, but never less — at the Maßstäbe where
 * the edge falls below it, the key (and with it the bar) stays this large and the type's plan counts it.
 */
export const STEPPER_KEY_MIN = 44;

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
 * The segment's sizes at a factor.
 *
 * @param factor - The Maßstab.
 * @returns The sizes.
 */
export const segmentSizes = (factor: number): SegmentSizes => scaled(SEGMENT_DESIGN, factor);
