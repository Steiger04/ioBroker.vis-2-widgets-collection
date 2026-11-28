/**
 * The frame's Eckeneinzug (ADR-0125): where CollectionBase's surfaces, lines and corner icon keep
 * out of the Theme-Ecken.
 *
 * @module components/useFrameCornerInset
 * @remarks
 * CollectionBase draws two surfaces — the Rahmenfläche (`BASE-PAPER-0`) and the Inhaltsfläche
 * (`BASE-PAPER-1`) — with the Rahmen-Kopfzeile and -Fußzeile on the first and the corner icon in
 * the top-right corner. This hook decides, from the rule in {@link module:lib/theme/cornerInset}
 * and the sizes the browser draws the surfaces at:
 * - which surface is square: the widget's own `squaredCorner`, the Inhaltsfläche without padding,
 *   and — only where Theme-Ecken would inset — a surface that paints nothing (ADR-0125 no. 7, 8);
 * - the contents' Eckeneinzug: the Inhaltsfläche's own corners, or the Rahmenfläche's beyond the
 *   spacing between the two (padding, header and footer lines) — the larger per side, the widget's
 *   own padding counted towards it. Circle and ellipse keep their own round clip (no. 9);
 * - where header and footer sit: the inset of their two corners on both axes, their half padding
 *   counted, and out of the opposite corner's arc where it reaches their height (no. 5);
 * - the corner icon's inset: the top-right corner's (no. 5).
 *
 * Without Theme-Ecken nothing is measured and every value is the one the frame has without them.
 */
import { useMemo } from 'react';
import { useTheme } from '@mui/material/styles';

import useElementDimensions from '../hooks/useElementDimensions';
import optionalNumber from '../lib/helper/optionalNumber';
import {
    cornerGeometryOf,
    cornerInset,
    insetPadding,
    lineInset,
    sideBySide,
    type CornerGeometry,
    type Sides,
} from '../lib/theme/cornerInset';
import { themeSpacingPx } from '../lib/theme/themeSpacing';
import { isPlainObject } from '../lib/theme/themeUtils';
import type { BaseFieldsRxData } from '../types/field-definitions/base-fields';

/** What a frame surface paints: its resolved background, its shadow depth and its outline. */
export interface SurfacePaint {
    /** The resolved `background`; unset is MUI's Paper colour, `'transparent'` paints nothing. */
    background: unknown;
    /** The shadow depth. */
    elevation: number;
    /** Whether it draws the outline. */
    outlined: boolean;
}

/** What the hook reads from the frame. */
export interface FrameCornerInsetInput {
    /** The Rahmenfläche (`BASE-PAPER-0`), `null` until it mounts. */
    frame: HTMLElement | null;
    /** The slot the Inhaltsfläche fills (`BASE-BOX-1`), `null` until it mounts. */
    slot: HTMLElement | null;
    /** The header line (`BASE-HEADER`), `null` until it mounts. */
    header: HTMLElement | null;
    /** The footer line (`BASE-FOOTER`), `null` until it mounts. */
    footer: HTMLElement | null;
    /** What the Rahmenfläche paints. */
    framePaint: SurfacePaint;
    /** What the Inhaltsfläche paints, before the widget's own `sx`. */
    contentPaint: SurfacePaint;
    /**
     * The widget's own `sx` on the Inhaltsfläche: a `background` in it is what the surface paints,
     * a uniform `p`/`padding` (spacing units) is spacing the contents keep already.
     */
    ownSx: unknown;
    /** The widget's frame settings. */
    settings: Pick<BaseFieldsRxData, 'basePadding' | 'squaredCorner' | 'square' | 'circle' | 'ellipse'>;
    /** Whether the header line shows text. */
    headerShown: boolean;
    /** Whether the footer line shows text. */
    footerShown: boolean;
}

/** Where a frame line keeps its text, px: from the Rahmenfläche's top or bottom edge, and from its sides. */
export interface LinePlace {
    edge: number;
    left: number;
    right: number;
}

/** The contents' Eckeneinzug, the Inhaltsfläche's padding, and what that padding adds to the widget's own. */
export interface ContentInset {
    /** The Eckeneinzug the Content-Box lies inside, published with it. */
    inset: Sides;
    /** The Inhaltsfläche's padding: the inset with the widget's own padding counted. */
    padding: Sides;
    /** What the padding adds to the widget's own; nothing to add while it keeps its own. */
    added: Sides;
}

/** The frame's corner decisions. */
export interface FrameCornerInset {
    /** Whether the Rahmenfläche is square. */
    frameSquare: boolean;
    /** Whether the Inhaltsfläche is square. */
    contentSquare: boolean;
    /** The header's place; `undefined` where it keeps its place as without Theme-Ecken. */
    headerPlace: LinePlace | undefined;
    /** The footer's place; `undefined` where it keeps its place as without Theme-Ecken. */
    footerPlace: LinePlace | undefined;
    /** The contents' Eckeneinzug and the Inhaltsfläche's padding. */
    content: ContentInset;
    /** The Eckeneinzug of the top-right corner the corner icon keeps, px. */
    iconInset: number;
}

/** No spacing on any side. */
const NO_SIDES: Sides = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/** No Eckeneinzug: the Inhaltsfläche keeps the widget's own padding as it is. */
const NO_CONTENT_INSET: ContentInset = { inset: NO_SIDES, padding: NO_SIDES, added: NO_SIDES };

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
function wouldInset(
    geometry: CornerGeometry | undefined,
    size: { width: number; height: number } | undefined,
): boolean {
    return insetPadding(cornerInset(geometry, { paints: true, square: false, size }).total) !== undefined;
}

/** A measured size, or `undefined` while either side is unknown. */
function sizeOf(width: number | undefined, height: number | undefined): { width: number; height: number } | undefined {
    return width === undefined || height === undefined ? undefined : { width, height };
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
 * The frame's Eckeneinzug: square surfaces, the contents' inset, the lines' places and the corner
 * icon's inset (see the module remarks).
 *
 * @param input - The frame's elements, paint, own `sx`, settings and lines.
 * @returns The frame's corner decisions; without Theme-Ecken the ones the frame has without them.
 */
export default function useFrameCornerInset(input: FrameCornerInsetInput): FrameCornerInset {
    const { framePaint, contentPaint, ownSx, settings, headerShown, footerShown } = input;
    const theme = useTheme();
    const geometry = cornerGeometryOf(theme);

    // The sizes the surfaces are drawn at: the browser scales large corners down to fit a small
    // surface, and the Eckeneinzug counts the radius it draws. The Inhaltsfläche fills the slot's
    // content area — square: its shorter side —; header and footer lines hold their height between
    // the Rahmenfläche's edge and the Inhaltsfläche. Unknown until measured; observed only with
    // Theme-Ecken.
    const frameMeasured = useElementDimensions(geometry ? input.frame : null);
    const slotMeasured = useElementDimensions(geometry ? input.slot : null);
    const headerMeasured = useElementDimensions(geometry ? input.header : null).height;
    const footerMeasured = useElementDimensions(geometry ? input.footer : null).height;
    const slotSide =
        slotMeasured.width === undefined || slotMeasured.height === undefined
            ? undefined
            : Math.min(slotMeasured.width, slotMeasured.height);
    const frameSize = sizeOf(frameMeasured.width, frameMeasured.height);
    const contentSize = settings.square ? sizeOf(slotSide, slotSide) : sizeOf(slotMeasured.width, slotMeasured.height);
    const frameHeight = frameMeasured.height;

    // The widget's own sx: its background is what the Inhaltsfläche paints, its uniform padding is
    // spacing the contents keep.
    const own = isPlainObject(ownSx) ? ownSx : undefined;
    const ownBackground: unknown = own && 'background' in own ? own.background : contentPaint.background;
    const ownPaddingPx = themeSpacingPx(theme, Number(own?.p ?? own?.padding ?? 0) || 0);
    const basePaddingPx = themeSpacingPx(theme, optionalNumber(settings.basePadding) ?? 0);
    const halfPaddingPx = basePaddingPx / 2;

    // Whether each surface paints anything — it matters only where Theme-Ecken inset: an invisible
    // surface is not rounded then (no. 7); at or below the vis-2 radius it keeps the rounding it has
    // without Theme-Ecken (spec user story 10).
    const framePaints = surfacePaints(framePaint);
    const contentPaints = surfacePaints({ ...contentPaint, background: ownBackground });
    const frameSquare = !!settings.squaredCorner || (!framePaints && wouldInset(geometry, frameSize));
    const contentSquare =
        !settings.basePadding || !!settings.squaredCorner || (!contentPaints && wouldInset(geometry, contentSize));
    const roundForm = !!settings.circle || !!settings.ellipse;

    // The Rahmenfläche's Eckeneinzug per corner: what lies at one or two of its corners keeps it —
    // header and footer, the corner icon. Circle and ellipse round only the Inhaltsfläche: the
    // Rahmenfläche keeps its Theme-Ecken, and so do the lines on it.
    const frameWidth = frameMeasured.width;
    const frameSurface = useMemo(
        () => ({ paints: framePaints, square: frameSquare, size: sizeOf(frameWidth, frameHeight) }),
        [framePaints, frameSquare, frameWidth, frameHeight],
    );
    const frameCorners = useMemo(() => cornerInset(geometry, frameSurface).corners, [geometry, frameSurface]);

    // The lines' ends keep out of every arc that reaches their height — on a small surface the
    // browser lets one corner span almost the whole side. The distance to the far edge is known
    // once the Rahmenfläche and the line are measured.
    const farGap = (edge: number, line: number | undefined): number | undefined =>
        frameHeight === undefined || line === undefined ? undefined : frameHeight - edge - line;
    const headerCorners = Math.max(frameCorners.topLeft, frameCorners.topRight);
    const footerCorners = Math.max(frameCorners.bottomLeft, frameCorners.bottomRight);
    const headerEdge = Math.max(headerCorners, halfPaddingPx);
    const footerEdge = Math.max(footerCorners, halfPaddingPx);
    const headerPlace = linePlace(
        headerShown,
        headerCorners,
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: headerEdge, bottom: farGap(headerEdge, headerMeasured) }),
    );
    const footerPlace = linePlace(
        footerShown,
        footerCorners,
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: farGap(footerEdge, footerMeasured), bottom: footerEdge }),
    );
    // How much further the lines sit from the edge than their half padding: spacing the contents keep too.
    const headerDrop = headerPlace ? headerPlace.edge - halfPaddingPx : 0;
    const footerRise = footerPlace ? footerPlace.edge - halfPaddingPx : 0;
    const headerHeight = headerMeasured ?? 0;
    const footerHeight = footerMeasured ?? 0;
    const contentWidth = contentSize?.width;
    const contentHeight = contentSize?.height;

    // The contents' Eckeneinzug: the Inhaltsfläche's own corners, or the Rahmenfläche's beyond the
    // spacing between the two (a square or invisible Inhaltsfläche, padding 0) — the larger per side.
    const content = useMemo((): ContentInset => {
        if (!geometry || roundForm) {
            return NO_CONTENT_INSET;
        }
        // Between the Rahmenfläche's edge and the Inhaltsfläche: the padding, plus the header line
        // above and the footer line below, each with its own Eckeneinzug.
        const held = {
            top: basePaddingPx + headerHeight + headerDrop,
            right: basePaddingPx,
            bottom: basePaddingPx + footerHeight + footerRise,
            left: basePaddingPx,
        };
        const fromFrame = cornerInset(geometry, frameSurface, held).beyond;
        const inset = cornerInset(
            geometry,
            { paints: contentPaints, square: contentSquare, size: sizeOf(contentWidth, contentHeight) },
            fromFrame,
        ).total;
        // The widget's own padding counts towards the inset side by side.
        const { total: padding, beyond: added } = sideBySide(inset, ownPaddingPx);
        return { inset, padding, added };
    }, [
        geometry,
        roundForm,
        frameSurface,
        contentPaints,
        contentSquare,
        basePaddingPx,
        ownPaddingPx,
        headerHeight,
        footerHeight,
        headerDrop,
        footerRise,
        contentWidth,
        contentHeight,
    ]);

    // The corner icon keeps the inset of its corner, the top right: the Rahmenfläche's where it
    // paints and is round, else the painted Inhaltsfläche's (circle and ellipse keep their own round
    // clip). It is anchored outside both surfaces — their clip does not reach it — so it moves in by
    // the whole inset: it keeps to the arc as it does at the vis-2 radius.
    const iconInset = useMemo((): number => {
        if (framePaints && !frameSquare) {
            return frameCorners.topRight;
        }
        if (roundForm) {
            return 0;
        }
        return cornerInset(geometry, {
            paints: contentPaints,
            square: contentSquare,
            size: sizeOf(contentWidth, contentHeight),
        }).corners.topRight;
    }, [
        framePaints,
        frameSquare,
        frameCorners,
        roundForm,
        geometry,
        contentPaints,
        contentSquare,
        contentWidth,
        contentHeight,
    ]);

    return { frameSquare, contentSquare, headerPlace, footerPlace, content, iconInset };
}
