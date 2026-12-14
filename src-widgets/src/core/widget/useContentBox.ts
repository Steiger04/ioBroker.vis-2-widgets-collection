/**
 * The Content-Box: the area a widget's contents live in, measured and published by the frame.
 *
 * @module core/widget/useContentBox
 * @remarks
 * CollectionBase measures its inner paper (BASE-PAPER-1) — so square/circle sizing, the outlined
 * border and padding are already reflected — and publishes `{ width, height }` around its
 * children (ADR-0098). Widget bodies read it with {@link useContentBox} instead of mounting their
 * own 100 % wrapper and ResizeObserver; they never read the frame's DOM, so the frame may
 * restructure freely. Both values are `undefined` until the first measurement, and outside
 * CollectionBase — a widget rendering without the frame measures itself.
 *
 * With Theme-Ecken the box is the area inside the Eckeneinzug (ADR-0125, addendum ADR-0098): the
 * frame keeps the contents out of the rounded corners with the inner paper's padding, which the
 * measurement leaves out, and publishes the Eckeneinzug per side next to the box (`cornerInset`) for a
 * type that keeps an inner spacing of its own.
 *
 * Under circle and ellipse the frame clips the inner paper round and keeps no spacing of its own —
 * a widget drawing round content (Gauge) fills the whole box. Next to the box it publishes the
 * Rundungseinzug (`roundInset`): how far a rectangle has to keep from each edge to lie whole inside
 * the round clip. The box does not leave it out; a type that plans rectangular content keeps it.
 */

import { createContext, useContext, useMemo } from 'react';
import useElementDimensions from '@/core/util/useElementDimensions';
import { insetPadding, type Sides } from '@/core/theme/cornerInset';

/** The Content-Box in px (rounded); `undefined` until measured. */
export interface ContentBox {
    readonly width: number | undefined;
    readonly height: number | undefined;
    /**
     * The Eckeneinzug per side in px (ADR-0125): how far the box lies inside the edges of the
     * surface the contents are clipped by. Absent while there is none — without Theme-Ecken, with
     * corners at the vis-2 radius, on square and invisible surfaces.
     */
    readonly cornerInset?: Sides;
    /**
     * The Rundungseinzug per side in px: under circle and ellipse, how far the largest rectangle
     * inside the round clip lies from the box's edges. Unlike {@link ContentBox.cornerInset} the box
     * still contains it. Absent without a round form.
     */
    readonly roundInset?: Sides;
}

/** The largest rectangle inside an ellipse keeps 1/√2 of each axis. */
const INSCRIBED_SHARE = Math.SQRT1_2;

/**
 * The Rundungseinzug of a box clipped to the ellipse (a circle on a square box) touching its edges.
 *
 * @param width - The box's width in px.
 * @param height - The box's height in px.
 * @returns Per side the distance of the largest rectangle inside the clip from the box's edge.
 */
export function roundInsetOf(width: number, height: number): Sides {
    const across = (width * (1 - INSCRIBED_SHARE)) / 2;
    const down = (height * (1 - INSCRIBED_SHARE)) / 2;
    return { top: down, right: across, bottom: down, left: across };
}

/** The box before the first measurement, and outside the frame. */
const UNMEASURED: ContentBox = Object.freeze({ width: undefined, height: undefined });

/** The published box — provided by CollectionBase around its children. */
export const ContentBoxContext = createContext<ContentBox>(UNMEASURED);

/**
 * Test seam: the box the frame publishes instead of measuring — exactly as given, its Eckeneinzug
 * per side optional. Provided only by the test scene (`withContentBox` in testing/collectionScene)
 * — DOM tests run on an inert ResizeObserver; production never sets it.
 */
export const InjectedContentBoxContext = createContext<ContentBox | undefined>(undefined);

/**
 * The frame's side: measures the element the contents live in, unless the test scene injects a
 * box. Called by CollectionBase only.
 *
 * @param element - The frame's inner paper, `null` until it mounts.
 * @param inset - The Eckeneinzug per side, published next to the box (ADR-0125).
 * @param round - Whether the frame clips the inner paper round (circle, ellipse).
 * @returns The box to publish, referentially stable until its size, inset or form changes.
 */
export function useMeasuredContentBox(element: HTMLElement | null, inset: Sides, round = false): ContentBox {
    const injected = useContext(InjectedContentBoxContext);
    const { width, height } = useElementDimensions(injected ? null : element);

    return useMemo(() => {
        if (injected) {
            return injected;
        }
        // No Eckeneinzug on any side: the box as measured, nothing to publish next to it.
        const box: ContentBox =
            insetPadding(inset) === undefined ? { width, height } : { width, height, cornerInset: inset };
        return round && width !== undefined && height !== undefined
            ? { ...box, roundInset: roundInsetOf(width, height) }
            : box;
    }, [injected, width, height, inset, round]);
}

/**
 * The Content-Box of the surrounding frame.
 *
 * @returns `{ width, height }` in px — both `undefined` until the first measurement and outside
 * CollectionBase.
 * @example
 * ```tsx
 * const { width, height } = useContentBox();
 * ```
 */
export default function useContentBox(): ContentBox {
    return useContext(ContentBoxContext);
}
