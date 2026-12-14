/**
 * The standard frame around a placed widget type: what the card takes off an outer widget size
 * before the type's content gets its box (ADR-0117, ADR-0122 Nachtrag 2026-11-27).
 *
 * @module widgets/families/shared/standardFrame
 * @remarks
 * The frame in the standard configuration — as a palette insert leaves it, with no Rahmenvorgabe:
 * the card's inset (`Generic.wrapContent`, `calc(100% - 8px)`), the header and the footer line
 * (`CollectionBase`, one MUI `body2` line each, counted flat; empty by default, they keep their
 * line) and the base padding of 1 unit of 8 px on both sides. Inside it the size-stage module keeps
 * the standard Inhaltsabstand all round and hands the type's rule the rest. A start size is an
 * outer size: it must hold the content's need with all of this around it, under the largest
 * Eckeneinzug as well.
 *
 * With Theme-Ecken the frame's Eckeneinzug (ADR-0125) comes off as well: the Content-Box lies inside
 * it, and the Inhaltsabstand counts towards it side by side — the larger of the two per side
 * (ADR-0122 Nachtrag 2026-11-28). The rule box reads it through the Rahmen-Geometrie of the standard
 * frame, the same decision the frame draws by. Pure; no component.
 */
import frameGeometry, { type SurfacePaint } from '@/core/widget/frameGeometry';
import { sideBySide, type CornerGeometry, type Sides } from '@/core/theme/cornerInset';
import { CORNER_RADIUS_MAX } from '@/core/theme/themeUtils';
import { CONTENT_INSET } from './contentInset';

import type { MeasuredBox } from './stageRule';

/** The card's inset in px. */
const CARD_INSET = 8;

/** One `body2` line (0.875rem × 1.43) in px: the frame's header and footer line. */
const FRAME_LINE = 20;

/** The standard base padding on one side in px (1 unit of 8 px). */
const BASE_PADDING = 8;

/** The standard spacing unit in px: start sizes and the Mini-Dialog count in it. */
export const SPACING = 8;

/** What the standard frame takes off an outer widget size, in px: 24 × 64. */
export const STANDARD_FRAME: MeasuredBox = {
    width: CARD_INSET + 2 * BASE_PADDING,
    height: CARD_INSET + 2 * FRAME_LINE + 2 * BASE_PADDING,
};

/** The standard Inhaltsabstand on one side in px: 12. */
export const STANDARD_INSET_SIDE = CONTENT_INSET.standard * SPACING;

/** The standard Inhaltsabstand on both sides in px: 2 × 12. */
const STANDARD_INSET = 2 * STANDARD_INSET_SIDE;

/** The Rahmenfläche with the card: the theme's paper colour, MUI's default shadow 1, no outline. */
const FRAME_PAINT: SurfacePaint = { background: undefined, elevation: 1, outlined: false };

/** The Inhaltsfläche with the card: the theme's paper colour, no shadow, no outline. */
const CONTENT_PAINT: SurfacePaint = { background: undefined, elevation: 0, outlined: false };

/** A box with a spacing per side taken off. */
const inside = (box: MeasuredBox, sides: Sides): MeasuredBox => ({
    width: box.width - sides.left - sides.right,
    height: box.height - sides.top - sides.bottom,
});

/**
 * The Eckeneinzug the standard frame keeps around its Content-Box for an outer widget size: the
 * Rahmen-Geometrie with both surfaces painted, the padding of 8 px and the two empty frame lines.
 */
const frameInsetOf = (outer: MeasuredBox, geometry: CornerGeometry): Sides =>
    frameGeometry({
        geometry,
        paddingPx: BASE_PADDING,
        frame: { size: { width: outer.width - CARD_INSET, height: outer.height - CARD_INSET }, paint: FRAME_PAINT },
        slot: { width: outer.width - STANDARD_FRAME.width, height: outer.height - STANDARD_FRAME.height },
        content: { paint: CONTENT_PAINT },
        header: { shown: false, height: FRAME_LINE },
        footer: { shown: false, height: FRAME_LINE },
        settings: { basePadding: 1 },
    }).content.inset;

/**
 * The Content-Box the standard frame publishes for an outer widget size (the size-stage module's
 * input, the Inhaltsabstand still in it).
 *
 * @param outer - The outer widget size in px.
 * @param geometry - The Theme-Ecken and the vis-2 radius; absent: no Theme-Ecken.
 * @returns The Content-Box in px.
 */
export const frameContentBoxOf = (outer: MeasuredBox, geometry?: CornerGeometry): MeasuredBox => {
    const slot = { width: outer.width - STANDARD_FRAME.width, height: outer.height - STANDARD_FRAME.height };
    return geometry ? inside(slot, frameInsetOf(outer, geometry)) : slot;
};

/**
 * The box a type's rule reads for an outer widget size: the standard frame and the standard
 * Inhaltsabstand taken off — with Theme-Ecken the frame's Eckeneinzug too, the Inhaltsabstand counted
 * towards it per side.
 *
 * @param outer - The outer widget size in px.
 * @param geometry - The Theme-Ecken and the vis-2 radius; absent: no Theme-Ecken.
 * @returns The box in px.
 */
export const ruleBoxOf = (outer: MeasuredBox, geometry?: CornerGeometry): MeasuredBox => {
    const box = frameContentBoxOf(outer, geometry);
    const frameInset = geometry ? frameInsetOf(outer, geometry) : 0;
    return inside(box, sideBySide(STANDARD_INSET_SIDE, frameInset).beyond);
};

/**
 * The largest Eckeneinzug ADR-0125 allows: every Theme-Ecke at the studio's ceiling of 96 px, counted
 * from a vis-2 radius of 0 (a host theme without rounding tolerates nothing). Any other theme and host
 * keep a smaller one, so a size that holds here holds under every Theme-Ecken.
 */
export const LARGEST_CORNER_INSET: CornerGeometry = {
    corners: {
        topLeft: CORNER_RADIUS_MAX,
        topRight: CORNER_RADIUS_MAX,
        bottomRight: CORNER_RADIUS_MAX,
        bottomLeft: CORNER_RADIUS_MAX,
    },
    baseRadius: 0,
};

/**
 * The start size around a content's least box: the outer size at which a placed widget shows that
 * content inside the standard frame and Inhaltsabstand — under the largest Eckeneinzug too
 * ({@link LARGEST_CORNER_INSET}), so the start stage holds whatever Theme-Ecken the theme sets —,
 * in whole spacing units of 8 px.
 *
 * @param least - The content's least box in px (the rule's input).
 * @returns The outer widget size in px.
 */
export const startSizeAround = (least: MeasuredBox): MeasuredBox => {
    const up = (px: number): number => Math.ceil(px / SPACING) * SPACING;
    const outer = {
        width: up(least.width + STANDARD_INSET + STANDARD_FRAME.width),
        height: up(least.height + STANDARD_INSET + STANDARD_FRAME.height),
    };
    // The Eckeneinzug grows with the surface only until its corners fit (CSS corner overlap), so a
    // step at a time reaches the least size that holds.
    while (ruleBoxOf(outer, LARGEST_CORNER_INSET).width < least.width) {
        outer.width += SPACING;
    }
    while (ruleBoxOf(outer, LARGEST_CORNER_INSET).height < least.height) {
        outer.height += SPACING;
    }
    return outer;
};
