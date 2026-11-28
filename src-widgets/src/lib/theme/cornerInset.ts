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

/**
 * A spacing per side from one value for all sides, or the per-side spacing as it is.
 *
 * @param spacing - One value for every side, or one per side (px).
 * @returns The spacing per side.
 */
function sidesOf(spacing: number | CornerInset): CornerInset {
    return typeof spacing === 'number' ? { top: spacing, right: spacing, bottom: spacing, left: spacing } : spacing;
}

/**
 * Per side what `spacing` keeps beyond `held`, never negative — what a surface adds to spacing its
 * contents keep already.
 *
 * @param spacing - The spacing per side (px).
 * @param held - The spacing already kept, for every side or per side (px).
 * @returns Per side `spacing − held`, at least 0.
 */
export function sidesBeyond(spacing: number | CornerInset, held: number | CornerInset): CornerInset {
    const wanted = sidesOf(spacing);
    const kept = sidesOf(held);
    return {
        top: Math.max(0, wanted.top - kept.top),
        right: Math.max(0, wanted.right - kept.right),
        bottom: Math.max(0, wanted.bottom - kept.bottom),
        left: Math.max(0, wanted.left - kept.left),
    };
}

/**
 * Per side the larger of two spacings — they count side by side, never as the sum.
 *
 * @param spacing - The spacing per side (px).
 * @param held - The other spacing, for every side or per side (px).
 * @returns Per side the larger of the two.
 */
export function sidesAtLeast(spacing: CornerInset, held: number | CornerInset): CornerInset {
    const kept = sidesOf(held);
    return {
        top: Math.max(spacing.top, kept.top),
        right: Math.max(spacing.right, kept.right),
        bottom: Math.max(spacing.bottom, kept.bottom),
        left: Math.max(spacing.left, kept.left),
    };
}

/**
 * Whether a spacing — per side or per corner — keeps anything at all.
 *
 * @param spacing - The spacing per side or per corner (px).
 * @returns Whether any value is above 0.
 */
export function keepsAnything(spacing: CornerInset | CornerInsets): boolean {
    return Object.values(spacing).some(value => value > 0);
}

/**
 * A spacing per side as a CSS `padding` value (top, right, bottom, left in px).
 *
 * @param spacing - The spacing per side.
 * @returns The padding, all four sides written out.
 */
export function sidesPadding(spacing: CornerInset): string {
    return `${spacing.top}px ${spacing.right}px ${spacing.bottom}px ${spacing.left}px`;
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
    const drawn = drawnRadii(geometry, surface);
    if (!geometry || !drawn) {
        return NO_CORNER_INSETS;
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

/** Where a line of text lies on a surface: its distance from the top and from the bottom edge, px. */
export interface LineGap {
    /** From the top edge to the line's top; absent while unknown (the surface or line not measured). */
    readonly top?: number;
    /** From the bottom edge to the line's bottom; absent while unknown. */
    readonly bottom?: number;
}

/**
 * The Eckeneinzug a line of text across a surface keeps at its two ends (the Rahmen-Kopfzeile and
 * -Fußzeile, ADR-0125 no. 5): per corner, the corner's Eckeneinzug as far as its arc — as the
 * browser draws it — still reaches into the line's height, so a corner at the line's own edge
 * keeps its full inset and the arc of an opposite corner counts only where it reaches the line
 * (CSS corner scaling lets one corner span almost the whole side of a small surface). Each end
 * keeps the larger value of its two corners; it falls continuously to 0 as the line leaves an arc.
 *
 * @param geometry - The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken.
 * @param surface - Whether the surface paints, whether it is square, and its size where known.
 * @param gap - The line's distance from the top and bottom edge; a corner on an edge at an unknown
 * distance is not counted.
 * @returns The spacing at the line's left and right end, px; 0 on a surface without an inset.
 */
export function lineInset(
    geometry: CornerGeometry | undefined,
    surface: SurfaceShape,
    gap: LineGap,
): { left: number; right: number } {
    const drawn = drawnRadii(geometry, surface);
    if (!geometry || !drawn) {
        return { left: 0, right: 0 };
    }
    const [topLeft, topRight, bottomRight, bottomLeft] = drawn;
    const atCorner = (radius: number, distance: number | undefined): number =>
        distance === undefined ? 0 : Math.min(insetOfCorner(radius, geometry.baseRadius), arcReach(radius, distance));
    return {
        left: Math.max(atCorner(topLeft, gap.top), atCorner(bottomLeft, gap.bottom)),
        right: Math.max(atCorner(topRight, gap.top), atCorner(bottomRight, gap.bottom)),
    };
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
    if (!geometry || !surface.paints || surface.square) {
        return held === 0 ? NO_CORNER_INSET : { ...sidesOf(held) };
    }
    const { topLeft, topRight, bottomRight, bottomLeft } = cornerInsets(geometry, surface);
    const ofCorners = {
        top: Math.max(topLeft, topRight),
        right: Math.max(topRight, bottomRight),
        bottom: Math.max(bottomRight, bottomLeft),
        left: Math.max(bottomLeft, topLeft),
    };
    return sidesAtLeast(ofCorners, held);
}

/**
 * The inset as a CSS `padding` value (top, right, bottom, left in px).
 *
 * @param inset - The inset per side.
 * @returns The padding, or `undefined` when the inset is 0 on every side (the surface keeps its own).
 */
export function cornerInsetPadding(inset: CornerInset): string | undefined {
    return keepsAnything(inset) ? sidesPadding(inset) : undefined;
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
    return sidesBeyond(cornerInset(geometry, surface, held), held);
}

/** A rounded surface that paints: a dialog window, a menu. */
const PAINTED_ROUND: SurfaceShape = Object.freeze({ paints: true, square: false });

/**
 * MUI's own padding of the dialog parts in px — fixed values, not theme spacing: `DialogTitle` 16 px
 * above and below and 24 px at the sides, `DialogContent` 20 px above and below and 24 px at the
 * sides, `DialogActions` 8 px all round.
 */
export const MUI_DIALOG_PADDING = Object.freeze({
    title: Object.freeze({ block: 16, inline: 24 }),
    content: Object.freeze({ block: 20, inline: 24 }),
    actions: 8,
});

/** What a dialog's parts keep from the window's edge, px. */
export interface DialogParts {
    /** The first part above (the title). */
    readonly top: number;
    /** Each part at the sides: every part reaches both. */
    readonly sides: readonly number[];
    /** The last part below (the actions, or the content of a dialog without them). */
    readonly bottom: number;
}

/**
 * The spacing a dialog's parts keep from the window's edge, per side — what counts towards the
 * window's Eckeneinzug: above the first part's, below the last part's, at the sides the least of
 * what the parts keep there.
 *
 * @param parts - What the parts keep above, at the sides and below.
 * @returns The spacing held per side, px.
 */
export function dialogPartsHeld(parts: DialogParts): CornerInset {
    const side = Math.min(...parts.sides);
    return { top: parts.top, right: side, bottom: parts.bottom, left: side };
}

/**
 * The spacing MUI's dialog parts keep from the window's edge with their default padding — for a
 * dialog of `DialogTitle`, `DialogContent` and `DialogActions`.
 */
export const DIALOG_PARTS_HELD: CornerInset = Object.freeze(
    dialogPartsHeld({
        top: MUI_DIALOG_PADDING.title.block,
        sides: [MUI_DIALOG_PADDING.title.inline, MUI_DIALOG_PADDING.content.inline, MUI_DIALOG_PADDING.actions],
        bottom: MUI_DIALOG_PADDING.actions,
    }),
);

/**
 * The spacing held by a dialog whose title bar and action bar keep `bar` px above and below and
 * whose content reaches the sides (the configurator modals).
 *
 * @param bar - What the title bar keeps above and the action bar below, px.
 * @returns The spacing held per side, px.
 */
export function barDialogHeld(bar: number): CornerInset {
    return dialogPartsHeld({ top: bar, sides: [0], bottom: bar });
}

/** The spacing MUI's menu list keeps above and below its entries (the List's 8 px), none at the sides. */
export const MENU_LIST_HELD: CornerInset = Object.freeze({ top: 8, right: 0, bottom: 8, left: 0 });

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
