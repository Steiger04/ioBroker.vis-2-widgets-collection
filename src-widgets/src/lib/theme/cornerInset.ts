/**
 * The Eckeneinzug (ADR-0125): how far the contents of a rounded Collection surface keep away
 * from its Theme-Ecken, per side.
 *
 * @module lib/theme/cornerInset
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
 * stay one rectangle. Spacing already held on a side counts towards it: the larger of the two
 * applies, never the sum.
 *
 * On a surface of known size the rule counts the radius the browser actually draws: CSS scales all
 * four corners down by one factor when the radii on a side add up to more than its length
 * (CSS Backgrounds 3, "corner overlap"). The inset never exceeds what that arc needs, so it never
 * asks for more padding than the surface has.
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

/** An inset per side, in px. */
export interface CornerInset {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
}

/** An inset per corner, in px. */
export interface CornerInsets {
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

/** No inset on any side. */
export const NO_CORNER_INSET: CornerInset = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/** No inset at any corner. */
const NO_CORNER_INSETS: CornerInsets = Object.freeze({ topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 });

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

/** Spacing held per side, from one value for all sides or one per side. */
function sidesOf(held: number | CornerInset): CornerInset {
    return typeof held === 'number' ? { top: held, right: held, bottom: held, left: held } : held;
}

/**
 * The Eckeneinzug of a surface per corner — for what lies at one corner only (the Rahmen-Kopfzeile
 * at the top two, the corner icon at the top right, ADR-0125 no. 5).
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints, whether it is square, and its size where known.
 * @returns The inset each corner asks for, in px; 0 at every corner of a surface without one.
 */
export function cornerInsets(geometry: CornerGeometry | undefined, surface: SurfaceShape): CornerInsets {
    if (!geometry || !surface.paints || surface.square) {
        return NO_CORNER_INSETS;
    }
    const { corners, baseRadius } = geometry;
    const radii = [corners.topLeft, corners.topRight, corners.bottomRight, corners.bottomLeft].map(
        radius => radius ?? DEFAULT_CORNER_RADIUS,
    ) as [number, number, number, number];
    const scale = cornerScale(radii, surface.size);
    const [topLeft, topRight, bottomRight, bottomLeft] = radii.map(radius => insetOfCorner(radius * scale, baseRadius));
    return { topLeft, topRight, bottomRight, bottomLeft };
}

/**
 * The Eckeneinzug of a surface per side, with the spacing it already holds counted towards it.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints and whether it is square.
 * @param held - Spacing already kept from the surface's edge (px), for all sides or per side.
 * @returns Per side the larger of the Eckeneinzug and the held spacing, in px.
 */
export function cornerInset(
    geometry: CornerGeometry | undefined,
    surface: SurfaceShape,
    held: number | CornerInset = 0,
): CornerInset {
    const kept = sidesOf(held);
    if (!geometry || !surface.paints || surface.square) {
        return held === 0 ? NO_CORNER_INSET : { ...kept };
    }
    const { topLeft, topRight, bottomRight, bottomLeft } = cornerInsets(geometry, surface);
    return {
        top: Math.max(topLeft, topRight, kept.top),
        right: Math.max(topRight, bottomRight, kept.right),
        bottom: Math.max(bottomRight, bottomLeft, kept.bottom),
        left: Math.max(bottomLeft, topLeft, kept.left),
    };
}

/**
 * The inset as a CSS `padding` value (top, right, bottom, left in px).
 *
 * @param inset - The inset per side.
 * @returns The padding, or `undefined` when the inset is 0 on every side (the surface keeps its own).
 */
export function cornerInsetPadding(inset: CornerInset): string | undefined {
    const { top, right, bottom, left } = inset;
    if (top <= 0 && right <= 0 && bottom <= 0 && left <= 0) {
        return undefined;
    }
    return `${top}px ${right}px ${bottom}px ${left}px`;
}

/**
 * What a surface adds to the spacing its contents already keep, per side: the Eckeneinzug less that
 * spacing, never negative — the larger of the two applies, never the sum.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints and whether it is square.
 * @param held - Spacing the contents keep from the surface's edge (px), for all sides or per side.
 * @returns The padding the surface adds per side, in px.
 */
export function cornerInsetBeyond(
    geometry: CornerGeometry | undefined,
    surface: SurfaceShape,
    held: number | CornerInset,
): CornerInset {
    const kept = sidesOf(held);
    const inset = cornerInset(geometry, surface, kept);
    return {
        top: Math.max(0, inset.top - kept.top),
        right: Math.max(0, inset.right - kept.right),
        bottom: Math.max(0, inset.bottom - kept.bottom),
        left: Math.max(0, inset.left - kept.left),
    };
}

/** A rounded surface that paints: a dialog window, a menu. */
const PAINTED_ROUND: SurfaceShape = Object.freeze({ paints: true, square: false });

/**
 * The spacing MUI's dialog parts keep from the window's edge with their default padding: the title
 * 16 px above (24 px at the sides), the content 24 px at the sides, the actions 8 px — for a dialog
 * of `DialogTitle`, `DialogContent` and `DialogActions`.
 */
export const DIALOG_PARTS_HELD: CornerInset = Object.freeze({ top: 16, right: 8, bottom: 8, left: 8 });

/**
 * The Eckeneinzug of a surface in a collection theme — for a surface outside the frame that keeps it
 * itself (a dialog window: the theme leaves dialogs to their own hulls).
 *
 * @param theme - The collection theme (`useTheme()`, or the `sx` callback's theme).
 * @param surface - Whether the surface paints and whether it is square; a painted, rounded one by default.
 * @returns The inset per side; 0 on every side without Theme-Ecken.
 */
export function surfaceCornerInset(theme: Theme, surface: SurfaceShape = PAINTED_ROUND): CornerInset {
    return cornerInset(cornerGeometryOf(theme), surface);
}

/**
 * The padding a surface in a collection theme adds for the Eckeneinzug, counting the spacing its
 * contents already keep (a dialog's title, content and actions; a part that reaches the edge keeps 0).
 *
 * @param theme - The collection theme (`useTheme()`, or the `sx` callback's theme).
 * @param held - Spacing the contents keep from the surface's edge (px), for all sides or per side.
 * @param surface - Whether the surface paints and whether it is square; a painted, rounded one by default.
 * @returns The CSS padding, or `undefined` where it adds nothing (always without Theme-Ecken).
 */
export function surfaceCornerPadding(
    theme: Theme,
    held: number | CornerInset,
    surface: SurfaceShape = PAINTED_ROUND,
): string | undefined {
    return cornerInsetPadding(cornerInsetBeyond(cornerGeometryOf(theme), surface, held));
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
