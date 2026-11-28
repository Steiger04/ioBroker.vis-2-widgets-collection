/**
 * The Rahmen-Geometrie (ADR-0125, addendum "closing architecture review" no. 3): the frame's corner
 * decision for one widget, pure.
 *
 * @module components/frameGeometry
 * @remarks
 * CollectionBase draws two surfaces — the Rahmenfläche (`BASE-PAPER-0`) and the Inhaltsfläche
 * (`BASE-PAPER-1`) — with the Rahmen-Kopfzeile and -Fußzeile on the first and the corner icon in
 * the top-right corner. From the sizes the browser draws them at (measured by
 * {@link module:components/useFrameCornerInset}), what each surface paints, the frame settings and
 * the contents' own spacing, this module decides with the rule in
 * {@link module:lib/theme/cornerInset}:
 * - which surface is square: the widget's own `squaredCorner`, the Inhaltsfläche without padding,
 *   and — only where Theme-Ecken would inset — a surface that paints nothing (ADR-0125 no. 7, 8);
 * - the contents' Eckeneinzug: the Inhaltsfläche's own corners, or the Rahmenfläche's beyond the
 *   spacing between the two (padding, header and footer lines) — the larger per side, the widget's
 *   own padding counted towards it. Circle and ellipse keep their own round clip (no. 9);
 * - where header and footer sit: the inset of their two corners on both axes, their half padding
 *   counted, and out of the opposite corner's arc where it reaches their height (no. 5); how far
 *   they drop below their half padding is spacing the contents hold;
 * - the corner icon's inset: the top-right corner's (no. 5).
 *
 * It returns each surface's paint with its squareness, so the frame draws both from one output.
 * Without Theme-Ecken every value is the one the frame has without them.
 */

import {
    cornerInset,
    insetPadding,
    lineInset,
    sideBySide,
    type CornerGeometry,
    type Sides,
} from '../lib/theme/cornerInset';
import type { BaseFieldsRxData } from '../types/field-definitions/base-fields';

/** A measured size in px. */
export interface Size {
    readonly width: number;
    readonly height: number;
}

/** What a frame surface paints: its resolved background, its shadow depth and its outline. */
export interface SurfacePaint {
    /** The resolved `background`; unset is MUI's Paper colour, `'transparent'` paints nothing. */
    readonly background: unknown;
    /** The shadow depth. */
    readonly elevation: number;
    /** Whether it draws the outline. */
    readonly outlined: boolean;
}

/** A frame line as measured: whether it shows text, and its height once measured. */
export interface FrameLine {
    readonly shown: boolean;
    /** Its height in px; absent until measured. */
    readonly height?: number;
}

/** What the Rahmen-Geometrie decides from. */
export interface FrameGeometryInput {
    /** The Theme-Ecken and the vis-2 radius; `undefined` without Theme-Ecken. */
    readonly geometry: CornerGeometry | undefined;
    /** The frame's padding (`basePadding`) in px, as the theme draws it. */
    readonly paddingPx: number;
    /** The Rahmenfläche: its measured size (absent until measured) and what it paints. */
    readonly frame: { readonly size?: Size; readonly paint: SurfacePaint };
    /** The content area of the slot the Inhaltsfläche fills (`BASE-BOX-1`); absent until measured. */
    readonly slot?: Size;
    /**
     * The Inhaltsfläche: what it paints (the widget's own background counted) and the spacing the
     * widget keeps on it itself in px (the Slider's padding); absent: none.
     */
    readonly content: { readonly paint: SurfacePaint; readonly ownPaddingPx?: number };
    /** The Rahmen-Kopfzeile. */
    readonly header: FrameLine;
    /** The Rahmen-Fußzeile. */
    readonly footer: FrameLine;
    /** The widget's frame settings. */
    readonly settings: Pick<BaseFieldsRxData, 'basePadding' | 'squaredCorner' | 'square' | 'circle' | 'ellipse'>;
}

/** Where a frame line keeps its text, px: from the Rahmenfläche's top or bottom edge, and from its sides. */
export interface LinePlace {
    readonly edge: number;
    readonly left: number;
    readonly right: number;
}

/** A frame surface as drawn: what it paints and whether it is square. */
export interface FrameSurface {
    readonly paint: SurfacePaint;
    readonly square: boolean;
}

/** The Inhaltsfläche as drawn, with the contents' Eckeneinzug. */
export interface ContentSurface extends FrameSurface {
    /** The Eckeneinzug the Content-Box lies inside, published with it. */
    readonly inset: Sides;
    /**
     * The Inhaltsfläche's padding: the inset with the widget's own padding counted; `undefined`
     * where it keeps its own (no inset, or the own padding keeps it already).
     */
    readonly padding: Sides | undefined;
}

/** The frame's corner decisions. */
export interface FrameGeometry {
    /** The Rahmenfläche. */
    readonly frame: FrameSurface;
    /** The Inhaltsfläche and the contents' Eckeneinzug. */
    readonly content: ContentSurface;
    /** The header's place; `undefined` where it keeps its place as without Theme-Ecken. */
    readonly header: LinePlace | undefined;
    /** The footer's place; `undefined` where it keeps its place as without Theme-Ecken. */
    readonly footer: LinePlace | undefined;
    /**
     * The spacing between the Rahmenfläche's edge and the Inhaltsfläche's slot per side, px: the
     * padding, and the lines with how far they drop below their half padding (as far as measured).
     * The Rahmenfläche's Eckeneinzug counts it as spacing the contents hold.
     */
    readonly held: Sides;
    /** The Eckeneinzug of the top-right corner the corner icon keeps, px. */
    readonly iconInset: number;
}

/** No spacing on any side. */
const NO_SIDES: Sides = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/**
 * Whether a frame surface paints anything (ADR-0125 no. 7): a colour, a shadow or an outline.
 *
 * @param paint - The surface's background, shadow depth and outline.
 * @returns Whether anything of the surface is visible.
 */
function surfacePaints(paint: SurfacePaint): boolean {
    return paint.outlined || paint.elevation > 0 || paint.background !== 'transparent';
}

/**
 * Whether a surface of this size would keep an Eckeneinzug if it painted: some corner, as the
 * browser draws it, above the vis-2 radius. False without Theme-Ecken.
 */
function wouldInset(geometry: CornerGeometry | undefined, size: Size | undefined): boolean {
    return insetPadding(cornerInset(geometry, { paints: true, square: false, size }).total) !== undefined;
}

/**
 * Where a frame line sits within the Eckeneinzug: from its edge by the inset of the two corners
 * there, the half padding it already keeps counted towards it — the larger, never the sum —; from
 * the sides by what the rule asks at its two ends ({@link lineInset}).
 *
 * @param shown - Whether the line shows text; an empty or hidden line moves nothing.
 * @param edgeCorners - The larger inset of the two corners on the line's edge.
 * @param halfPadding - The half padding the line keeps from the edge, px.
 * @param ends - The spacing the line keeps at its left and right end.
 * @param ends.left - At its left end, px.
 * @param ends.right - At its right end, px.
 * @returns The line's place, or `undefined` where it keeps its place as without Theme-Ecken.
 */
function linePlace(
    shown: boolean,
    edgeCorners: number,
    halfPadding: number,
    ends: { left: number; right: number },
): LinePlace | undefined {
    return shown && (edgeCorners > halfPadding || ends.left > 0 || ends.right > 0)
        ? { edge: Math.max(edgeCorners, halfPadding), left: ends.left, right: ends.right }
        : undefined;
}

/**
 * The frame's corner decisions: square surfaces, the contents' inset, the lines' places and the
 * corner icon's inset (see the module remarks).
 *
 * @param input - The measured sizes, paint, settings, own spacing and Theme-Ecken.
 * @returns The frame's corner decisions; without Theme-Ecken the ones the frame has without them.
 */
export default function frameGeometry(input: FrameGeometryInput): FrameGeometry {
    const { geometry, paddingPx, slot, settings, header, footer } = input;
    const framePaint = input.frame.paint;
    const contentPaint = input.content.paint;

    // The Inhaltsfläche fills the slot's content area; square and circle take its shorter side, as
    // the frame sizes it (useSize).
    const slotSide = slot && Math.min(slot.width, slot.height);
    const contentSize: Size | undefined =
        (settings.square || settings.circle) && slotSide !== undefined ? { width: slotSide, height: slotSide } : slot;
    const frameSize = input.frame.size;

    const ownPaddingPx = input.content.ownPaddingPx ?? 0;
    const basePaddingPx = paddingPx;
    const halfPaddingPx = basePaddingPx / 2;

    // Whether each surface paints anything — it matters only where Theme-Ecken inset: an invisible
    // surface is not rounded then (no. 7); at or below the vis-2 radius it keeps the rounding it has
    // without Theme-Ecken (spec user story 10).
    const framePaints = surfacePaints(framePaint);
    const contentPaints = surfacePaints(contentPaint);
    const frameSquare = !!settings.squaredCorner || (!framePaints && wouldInset(geometry, frameSize));
    const contentSquare =
        !settings.basePadding || !!settings.squaredCorner || (!contentPaints && wouldInset(geometry, contentSize));
    const roundForm = !!settings.circle || !!settings.ellipse;

    // The Rahmenfläche's Eckeneinzug per corner: what lies at one or two of its corners keeps it —
    // header and footer, the corner icon. Circle and ellipse round only the Inhaltsfläche: the
    // Rahmenfläche keeps its Theme-Ecken, and so do the lines on it.
    const frameSurface = { paints: framePaints, square: frameSquare, size: frameSize };
    const frameCorners = cornerInset(geometry, frameSurface).corners;
    const contentSurface = { paints: contentPaints, square: contentSquare, size: contentSize };

    // The lines' ends keep out of every arc that reaches their height — on a small surface the
    // browser lets one corner span almost the whole side. The distance to the far edge is known
    // once the Rahmenfläche and the line are measured.
    const frameHeight = frameSize?.height;
    const farGap = (edge: number, line: number | undefined): number | undefined =>
        frameHeight === undefined || line === undefined ? undefined : frameHeight - edge - line;
    const headerCorners = Math.max(frameCorners.topLeft, frameCorners.topRight);
    const footerCorners = Math.max(frameCorners.bottomLeft, frameCorners.bottomRight);
    const headerEdge = Math.max(headerCorners, halfPaddingPx);
    const footerEdge = Math.max(footerCorners, halfPaddingPx);
    const headerPlace = linePlace(
        header.shown,
        headerCorners,
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: headerEdge, bottom: farGap(headerEdge, header.height) }),
    );
    const footerPlace = linePlace(
        footer.shown,
        footerCorners,
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: farGap(footerEdge, footer.height), bottom: footerEdge }),
    );

    // Between the Rahmenfläche's edge and the Inhaltsfläche: the padding, plus the header line
    // above and the footer line below, each with how much further it sits from the edge than its
    // half padding.
    const headerDrop = headerPlace ? headerPlace.edge - halfPaddingPx : 0;
    const footerRise = footerPlace ? footerPlace.edge - halfPaddingPx : 0;
    const held: Sides = {
        top: basePaddingPx + (header.height ?? 0) + headerDrop,
        right: basePaddingPx,
        bottom: basePaddingPx + (footer.height ?? 0) + footerRise,
        left: basePaddingPx,
    };

    // The contents' Eckeneinzug: the Inhaltsfläche's own corners, or the Rahmenfläche's beyond the
    // spacing between the two (a square or invisible Inhaltsfläche, padding 0) — the larger per side.
    // The widget's own padding counts towards it side by side.
    let inset: Sides = NO_SIDES;
    let padding: Sides | undefined;
    if (geometry && !roundForm) {
        const fromFrame = cornerInset(geometry, frameSurface, held).beyond;
        inset = cornerInset(geometry, contentSurface, fromFrame).total;
        const own = sideBySide(inset, ownPaddingPx);
        padding = insetPadding(own.beyond) === undefined ? undefined : own.total;
    }

    // The corner icon keeps the inset of its corner, the top right: the Rahmenfläche's where it
    // paints and is round, else the painted Inhaltsfläche's (circle and ellipse keep their own round
    // clip). It is anchored outside both surfaces — their clip does not reach it — so it moves in by
    // the whole inset: it keeps to the arc as it does at the vis-2 radius.
    let iconInset = 0;
    if (framePaints && !frameSquare) {
        iconInset = frameCorners.topRight;
    } else if (!roundForm) {
        iconInset = cornerInset(geometry, contentSurface).corners.topRight;
    }

    return {
        frame: { paint: framePaint, square: frameSquare },
        content: { paint: contentPaint, square: contentSquare, inset, padding },
        header: headerPlace,
        footer: footerPlace,
        held,
        iconInset,
    };
}
