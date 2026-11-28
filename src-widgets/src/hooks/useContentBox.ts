/**
 * The Content-Box: the area a widget's contents live in, measured and published by the frame.
 *
 * @module hooks/useContentBox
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
 */

import { createContext, useContext, useMemo } from 'react';
import useElementDimensions from './useElementDimensions';
import { insetPadding, type Sides } from '../lib/theme/cornerInset';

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
}

/** The box before the first measurement, and outside the frame. */
const UNMEASURED: ContentBox = Object.freeze({ width: undefined, height: undefined });

/** The published box — provided by CollectionBase around its children. */
export const ContentBoxContext = createContext<ContentBox>(UNMEASURED);

/**
 * Test seam: the box the frame publishes instead of measuring — exactly as given, its Eckeneinzug
 * per side optional. Provided only by the test scene (`withContentBox` in lib/testing/collectionScene)
 * — DOM tests run on an inert ResizeObserver; production never sets it.
 */
export const InjectedContentBoxContext = createContext<ContentBox | undefined>(undefined);

/**
 * The frame's side: measures the element the contents live in, unless the test scene injects a
 * box. Called by CollectionBase only.
 *
 * @param element - The frame's inner paper, `null` until it mounts.
 * @param inset - The Eckeneinzug per side, published next to the box (ADR-0125).
 * @returns The box to publish, referentially stable until its size or inset changes.
 */
export function useMeasuredContentBox(element: HTMLElement | null, inset: Sides): ContentBox {
    const injected = useContext(InjectedContentBoxContext);
    const { width, height } = useElementDimensions(injected ? null : element);

    return useMemo(() => {
        if (injected) {
            return injected;
        }
        // No Eckeneinzug on any side: the box as measured, nothing to publish next to it.
        return insetPadding(inset) === undefined ? { width, height } : { width, height, cornerInset: inset };
    }, [injected, width, height, inset]);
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
