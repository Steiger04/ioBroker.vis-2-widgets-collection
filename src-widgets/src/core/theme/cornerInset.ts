/**
 * The Eckeneinzug (ADR-0125): how far the contents of a rounded Collection surface keep away
 * from its Theme-Ecken, per side.
 *
 * @module core/theme/cornerInset
 * @remarks
 * One rule for every surface — the frame's Rahmenfläche and Inhaltsfläche, and any other surface
 * that reads the collection theme (menus, popovers, dialogs). Pure: the corners and the vis-2
 * radius come from the resolved collection theme ({@link cornerGeometryOf}, written by
 * `resolveCollectionTheme`), whether the surface paints and whether it is square from the caller.
 *
 * Per corner the inset is the geometric bound for rectangular content, r·(1 − 1/√2) ≈ 0.29·r,
 * counted only above the vis-2 radius: what the vis-2 radius cuts off without Theme-Ecken is the
 * tolerance at every radius, so corners at (or below) it inset nothing, and the inset grows
 * continuously from there. Each side keeps the larger inset of its two corners — the contents
 * stay one rectangle.
 *
 * Spacing already held on a side counts towards it: the larger of the two applies, never the sum
 * (ADR-0125 no. 3 and 10). The rule forms that itself — {@link cornerInset} returns the total and
 * what the surface adds beyond the held spacing, {@link sideBySide} the same for an inset already
 * decided (the frame's, published with the Content-Box) —, so no caller adds up or subtracts sides.
 * A line across a surface takes its Linienlage by {@link linePlace} and keeps its ends by
 * {@link lineInset}; {@link insetPadding} writes a result as CSS padding.
 *
 * The drawn radius counts only where the caller passes the surface's size: CSS scales all four
 * corners down by one factor when the radii on a side add up to more than its length (CSS
 * Backgrounds 3, "corner overlap"), and the inset never exceeds what that arc needs, so it never
 * asks for more padding than the surface has. Without a size the corners count as set.
 */

import type { Theme } from '@mui/material/styles';

import type { CornerRadii } from './themeTypes';
import { DEFAULT_CORNER_RADIUS, isPlainObject } from './themeUtils';

/** The geometric bound for a rectangle in a corner of radius r is r·(1 − 1/√2). */
const BOUND_FACTOR = 1 - Math.SQRT1_2;

/** The theme key `resolveCollectionTheme` writes the corner geometry to (only with Theme-Ecken). */
export const CORNER_GEOMETRY_KEY = 'cornerGeometry';

/**
 * The Theme-Ecken of the collection theme and the radius they are counted from.
 */
export interface CornerGeometry {
    /** The four Theme-Ecken in px; a missing single corner counts as {@link DEFAULT_CORNER_RADIUS}. */
    readonly corners: CornerRadii;
    /**
     * The vis-2 radius in px: the radius that applies without Theme-Ecken (the host theme's
     * `shape.borderRadius` through the Host-Theme-Grenze, ADR-0078).
     */
    readonly baseRadius: number;
}

/** A spacing per side, in px: an Eckeneinzug, or spacing a surface or its parts already keep. */
export interface Sides {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
}

/** A value per corner, in px: the Eckeneinzug each corner asks for. */
export interface PerCorner {
    readonly topLeft: number;
    readonly topRight: number;
    readonly bottomRight: number;
    readonly bottomLeft: number;
}

/** What the rule needs to know about the surface itself. */
export interface SurfaceShape {
    /** Whether the surface paints anything (colour, shadow or outline); one that paints nothing is not rounded. */
    readonly paints: boolean;
    /** Whether the surface is square (`squaredCorner`, the Inhaltsfläche without padding). */
    readonly square: boolean;
    /**
     * The surface's size in px, where known: its corners are counted as the browser scales them
     * down to fit. Absent (not measured yet): the corners count as set.
     */
    readonly size?: { readonly width: number; readonly height: number };
}

/**
 * A surface that paints and keeps its Theme-Ecken — a menu, popover or dialog window; add its
 * `size` where known.
 */
export const PAINTED_ROUNDED_SURFACE: SurfaceShape = { paints: true, square: false };

/** The total spacing per side and what it keeps beyond the spacing already held. */
export interface HeldInset {
    /** Per side the larger of the inset and the held spacing — never the sum (px). */
    readonly total: Sides;
    /** Per side what {@link HeldInset.total} keeps beyond the held spacing, never negative (px). */
    readonly beyond: Sides;
}

/** A surface's Eckeneinzug: per corner, and per side with the held spacing counted. */
export interface CornerInset extends HeldInset {
    /** The inset each corner asks for — for what lies at one corner only (the corner icon, a close button). */
    readonly corners: PerCorner;
}

/** No inset at any corner. */
const NO_INSET_PER_CORNER: PerCorner = Object.freeze({ topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 });

/** The inset one corner of the drawn `radius` asks for above the vis-2 radius; never negative. */
function insetOfCorner(radius: number, baseRadius: number): number {
    return Math.max(0, BOUND_FACTOR * (radius - baseRadius));
}

/**
 * The factor CSS scales every corner of a surface by so that no side carries more radius than its
 * length (CSS Backgrounds 3, "corner overlap"); 1 when they fit or the size is unknown.
 */
function cornerScale(radii: readonly [number, number, number, number], size: SurfaceShape['size']): number {
    if (!size) {
        return 1;
    }
    const [topLeft, topRight, bottomRight, bottomLeft] = radii;
    const fit = (length: number, sum: number): number => (sum > 0 ? length / sum : Infinity);
    return Math.min(
        1,
        fit(size.width, topLeft + topRight),
        fit(size.width, bottomLeft + bottomRight),
        fit(size.height, topLeft + bottomLeft),
        fit(size.height, topRight + bottomRight),
    );
}

/** A spacing per side from one value for all sides, or the per-side spacing as it is. */
function sidesOf(spacing: number | Sides): Sides {
    return typeof spacing === 'number' ? { top: spacing, right: spacing, bottom: spacing, left: spacing } : spacing;
}

/** Whether a spacing per side keeps anything at all. */
function keepsAnything(spacing: Sides): boolean {
    return Object.values(spacing).some(value => value > 0);
}

/**
 * An inset already decided next to the spacing held there: per side the larger of the two applies,
 * never the sum (ADR-0125 no. 10) — for an inset that does not come from the corners here, e.g. the
 * Inhaltsabstand next to the frame's Eckeneinzug the Content-Box lies inside.
 *
 * @param spacing - The spacing per side, or one value for every side (px).
 * @param held - The spacing already kept, for every side or per side (px).
 * @returns The total per side and what `spacing` adds beyond `held`.
 */
export function sideBySide(spacing: number | Sides, held: number | Sides): HeldInset {
    const wanted = sidesOf(spacing);
    const kept = sidesOf(held);
    const total = {
        top: Math.max(wanted.top, kept.top),
        right: Math.max(wanted.right, kept.right),
        bottom: Math.max(wanted.bottom, kept.bottom),
        left: Math.max(wanted.left, kept.left),
    };
    return {
        total,
        beyond: {
            top: total.top - kept.top,
            right: total.right - kept.right,
            bottom: total.bottom - kept.bottom,
            left: total.left - kept.left,
        },
    };
}

/**
 * A spacing per side as a CSS `padding` value (top, right, bottom, left in px).
 *
 * @param spacing - The spacing per side, e.g. a {@link HeldInset}'s total or beyond.
 * @returns The padding, all four sides written out; `undefined` where it is 0 on every side (the
 * surface keeps its own).
 */
export function insetPadding(spacing: Sides): string | undefined {
    return keepsAnything(spacing)
        ? `${spacing.top}px ${spacing.right}px ${spacing.bottom}px ${spacing.left}px`
        : undefined;
}

/** The inset each corner of the surface asks for, px; 0 at every corner of a surface without one. */
function insetPerCorner(geometry: CornerGeometry | undefined, surface: SurfaceShape): PerCorner {
    const drawn = drawnRadii(geometry, surface);
    if (!geometry || !drawn) {
        return NO_INSET_PER_CORNER;
    }
    const [topLeft, topRight, bottomRight, bottomLeft] = drawn.map(radius =>
        insetOfCorner(radius, geometry.baseRadius),
    );
    return { topLeft, topRight, bottomRight, bottomLeft };
}

/**
 * The radii the browser draws at the four corners (top left, top right, bottom right, bottom left),
 * or `undefined` where the surface keeps no Eckeneinzug (no Theme-Ecken, paints nothing, square).
 */
function drawnRadii(
    geometry: CornerGeometry | undefined,
    surface: SurfaceShape,
): [number, number, number, number] | undefined {
    if (!geometry || !surface.paints || surface.square) {
        return undefined;
    }
    const { corners } = geometry;
    const radii = [corners.topLeft, corners.topRight, corners.bottomRight, corners.bottomLeft].map(
        radius => radius ?? DEFAULT_CORNER_RADIUS,
    ) as [number, number, number, number];
    const scale = cornerScale(radii, surface.size);
    return radii.map(radius => radius * scale) as [number, number, number, number];
}

/**
 * How far an arc of `radius` reaches in from the side, at `distance` from the edge it rounds:
 * the full radius at the edge, 0 from `radius` on.
 */
function arcReach(radius: number, distance: number): number {
    const along = Math.max(0, distance);
    return along >= radius ? 0 : radius - Math.sqrt(radius * radius - (radius - along) ** 2);
}

/**
 * How far a line's end keeps in from the side so that the arc of `radius` cuts it no more than the
 * vis-2 radius cuts content at its corner: the end's corner, moved in by the vis-2 radius's own
 * bound on both axes, lies inside the arc. At the corner's Eckeneinzug that is the Eckeneinzug;
 * closer to the edge it grows along the arc, further away it falls to 0. Convex in `distance`.
 */
function toleratedReach(radius: number, baseRadius: number, distance: number): number {
    const tolerance = BOUND_FACTOR * baseRadius;
    return Math.max(0, arcReach(radius, distance + tolerance) - tolerance);
}

/**
 * The spacing a line's end keeps from the corner of the drawn `radius` at `distance` from the edge
 * it rounds: the corner's Eckeneinzug as far as its arc still reaches the line, and closer to the
 * edge than that inset, as far as the arc asks ({@link toleratedReach}) — the larger of the two, so
 * a line at or below the Eckeneinzug keeps its ends as before and a line above it never cuts more.
 */
function endInset(radius: number, baseRadius: number, distance: number): number {
    return Math.max(
        Math.min(insetOfCorner(radius, baseRadius), arcReach(radius, distance)),
        toleratedReach(radius, baseRadius, distance),
    );
}

/** Where a line of text lies on a surface: its distance from the top and from the bottom edge, px. */
export interface LineGap {
    /** From the top edge to the line's top; absent while unknown (the surface or line not measured). */
    readonly top?: number;
    /** From the bottom edge to the line's bottom; absent while unknown. */
    readonly bottom?: number;
}

/** The spacing at a line's two ends, px. */
export interface LineEnds {
    readonly left: number;
    readonly right: number;
}

/**
 * The spacing at a line's two ends from the drawn corners: each end the larger value of its two
 * corners, a corner on an edge at an unknown distance not counted.
 */
function endsOf(
    drawn: readonly [number, number, number, number],
    gap: LineGap,
    atCorner: (radius: number, distance: number) => number,
): LineEnds {
    const [topLeft, topRight, bottomRight, bottomLeft] = drawn;
    const at = (radius: number, distance: number | undefined): number =>
        distance === undefined ? 0 : atCorner(radius, distance);
    return {
        left: Math.max(at(topLeft, gap.top), at(bottomLeft, gap.bottom)),
        right: Math.max(at(topRight, gap.top), at(bottomRight, gap.bottom)),
    };
}

/**
 * The Eckeneinzug a line of text across a surface keeps at its two ends (the Rahmen-Kopfzeile and
 * -Fußzeile, the Mini-Dialog's title line, ADR-0125 no. 5): per corner, the corner's Eckeneinzug as
 * far as its arc — as the browser draws it — still reaches into the line's height, so a corner at
 * the line's own edge keeps its full inset and the arc of an opposite corner counts only where it
 * reaches the line (CSS corner scaling lets one corner span almost the whole side of a small
 * surface). A line closer to the edge than a corner's inset keeps out of its arc as far as the arc
 * reaches there, with the tolerance of the vis-2 radius. Each end keeps the larger value of its two
 * corners; it changes continuously as the line moves.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints, whether it is square, and its size where known.
 * @param gap - The line's distance from the top and bottom edge; a corner on an edge at an unknown
 * distance is not counted.
 * @returns The spacing at the line's left and right end, px; 0 on a surface without an inset.
 */
export function lineInset(geometry: CornerGeometry | undefined, surface: SurfaceShape, gap: LineGap): LineEnds {
    const drawn = drawnRadii(geometry, surface);
    if (!geometry || !drawn) {
        return { left: 0, right: 0 };
    }
    return endsOf(drawn, gap, (radius, distance) => endInset(radius, geometry.baseRadius, distance));
}

/** A line across a surface, as the rule needs to know it for its Linienlage. */
export interface SurfaceLine {
    /** The edge the line lies along: a header or title line the top, a footer the bottom. */
    readonly edge: 'top' | 'bottom';
    /** The distance it keeps from its edge without Theme-Ecken (the frame's half padding), px. */
    readonly spacing: number;
    /** Its height in px; absent until measured (the arcs of the opposite edge are not counted then). */
    readonly height?: number;
}

/** Where a line lies on a surface: its distance from its edge and the spacing at its two ends, px. */
export interface LinePlace extends LineEnds {
    readonly edge: number;
}

/** The golden section's ratio. */
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** Golden-section steps: they narrow the interval to 0.618⁶⁰ ≈ 3·10⁻¹³ of its length. */
const GOLDEN_STEPS = 60;

/**
 * Where a convex function takes its minimum on [low, high]: by golden-section search, the bounds
 * taken where they are no worse — the upper first, so a line whose minimum is its deepest place
 * keeps that place exactly.
 */
function minimumOn(low: number, high: number, cost: (value: number) => number): number {
    if (high <= low) {
        return low;
    }
    let from = low;
    let to = high;
    let inner = to - GOLDEN * (to - from);
    let outer = from + GOLDEN * (to - from);
    let innerCost = cost(inner);
    let outerCost = cost(outer);
    for (let step = 0; step < GOLDEN_STEPS; step++) {
        if (innerCost <= outerCost) {
            to = outer;
            outer = inner;
            outerCost = innerCost;
            inner = to - GOLDEN * (to - from);
            innerCost = cost(inner);
        } else {
            from = inner;
            inner = outer;
            innerCost = outerCost;
            outer = from + GOLDEN * (to - from);
            outerCost = cost(outer);
        }
    }
    const found = (from + to) / 2;
    const foundCost = cost(found);
    if (cost(high) <= foundCost) {
        return high;
    }
    return cost(low) <= foundCost ? low : found;
}

/**
 * The Linienlage of a line across a surface (ADR-0125 no. 5 and addendum "lines on flat surfaces"):
 * the distance from its edge that costs the surface least, counted as a share — the lowering below
 * its spacing as a share of the surface's height, the spacing at its two ends as a share of its
 * width —, between its spacing and the Eckeneinzug of the two corners on its edge (the deepest a
 * line goes). On square and tall surfaces that is the Eckeneinzug on both axes; on flat ones the
 * line rises towards its edge and its ends keep further in at a round corner. The ends keep out of
 * every arc at the line's height ({@link lineInset}).
 *
 * The cost counts each end by how far the arcs ask at that distance with the vis-2 radius's
 * tolerance ({@link toleratedReach}): convex in the distance, so the place is unique and moves
 * continuously with size and corners, with no threshold. The ends returned are the line
 * operation's at that place.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints, whether it is square, and its size where known;
 * while the size is unknown the line lies at its deepest place.
 * @param line - The edge it lies along, its spacing there and its height.
 * @returns Its distance from its edge and the spacing at its ends, px; without an inset its
 * spacing and no spacing at the ends.
 */
export function linePlace(geometry: CornerGeometry | undefined, surface: SurfaceShape, line: SurfaceLine): LinePlace {
    const drawn = drawnRadii(geometry, surface);
    if (!geometry || !drawn) {
        return { edge: line.spacing, left: 0, right: 0 };
    }
    const { baseRadius } = geometry;
    const [topLeft, topRight, bottomRight, bottomLeft] = drawn;
    const onEdge = line.edge === 'top' ? [topLeft, topRight] : [bottomLeft, bottomRight];
    const deepest = Math.max(line.spacing, ...onEdge.map(radius => insetOfCorner(radius, baseRadius)));

    const { size } = surface;
    const gapAt = (edge: number): LineGap => {
        const far = size && line.height !== undefined ? size.height - edge - line.height : undefined;
        return line.edge === 'top' ? { top: edge, bottom: far } : { top: far, bottom: edge };
    };

    let edge = deepest;
    if (size && size.width > 0 && size.height > 0) {
        const cost = (distance: number): number => {
            const ends = endsOf(drawn, gapAt(distance), (radius, at) => toleratedReach(radius, baseRadius, at));
            return (distance - line.spacing) / size.height + (ends.left + ends.right) / size.width;
        };
        edge = minimumOn(line.spacing, deepest, cost);
    }
    return { edge, ...lineInset(geometry, surface, gapAt(edge)) };
}

/**
 * The Eckeneinzug of a surface: per corner, and per side with the spacing it already holds counted
 * towards it — the total, and what the surface adds beyond the held spacing.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints, whether it is square, and its size where known (the
 * drawn radius counts only with it).
 * @param held - Spacing already kept from the surface's edge (px), for all sides or per side: a
 * dialog's parts, a menu list's own spacing, the frame's padding and lines.
 * @returns The inset per corner; per side the larger of the corners' inset and the held spacing
 * (`total`) and what that keeps beyond the held spacing (`beyond`). Without an inset (no Theme-Ecken,
 * paints nothing, square) every corner is 0 and the total is the held spacing.
 */
export function cornerInset(
    geometry: CornerGeometry | undefined,
    surface: SurfaceShape,
    held: number | Sides = 0,
): CornerInset {
    const corners = insetPerCorner(geometry, surface);
    const { topLeft, topRight, bottomRight, bottomLeft } = corners;
    const ofCorners = {
        top: Math.max(topLeft, topRight),
        right: Math.max(topRight, bottomRight),
        bottom: Math.max(bottomRight, bottomLeft),
        left: Math.max(bottomLeft, topLeft),
    };
    return { corners, ...sideBySide(ofCorners, held) };
}

/**
 * The corner geometry of a resolved collection theme.
 *
 * @param theme - The collection theme (`useTheme()` below the CollectionProvider).
 * @returns The Theme-Ecken and the vis-2 radius, or `undefined` without Theme-Ecken (and for a
 * theme that did not come from `resolveCollectionTheme`).
 */
export function cornerGeometryOf(theme: Theme): CornerGeometry | undefined {
    const geometry: unknown = (theme as unknown as Record<string, unknown>)[CORNER_GEOMETRY_KEY];
    if (!isPlainObject(geometry) || !isPlainObject(geometry.corners) || typeof geometry.baseRadius !== 'number') {
        return undefined;
    }
    return geometry as unknown as CornerGeometry;
}
