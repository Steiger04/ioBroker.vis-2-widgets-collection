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
 * measurement leaves out, and publishes the Eckeneinzug per side next to the box (`inset`) for a
 * type that keeps an inner spacing of its own.
 */

import { createContext, useContext, useMemo } from 'react';
import useElementDimensions from './useElementDimensions';
import { NO_CORNER_INSET, type CornerInset } from '../lib/theme/cornerInset';

/** The Content-Box in px (rounded); `undefined` until measured. */
export interface ContentBox {
    readonly width: number | undefined;
    readonly height: number | undefined;
    /**
     * The Eckeneinzug per side in px (ADR-0125): how far the box lies inside the edges of the
     * surface the contents are clipped by. Absent while there is none — without Theme-Ecken, with
     * corners at the vis-2 radius, on square and invisible surfaces.
     */
    readonly inset?: CornerInset;
}

/** The box before the first measurement, and outside the frame. */
const UNMEASURED: ContentBox = Object.freeze({ width: undefined, height: undefined });

/** The published box — provided by CollectionBase around its children. */
export const ContentBoxContext = createContext<ContentBox>(UNMEASURED);

/**
 * Test seam: a fixed box the frame publishes instead of measuring. Provided only by the test
 * scene (`withContentBox` in lib/testing/collectionScene) — DOM tests run on an inert
 * ResizeObserver; production never sets it. It stands for the measurement without Theme-Ecken:
 * with them the frame takes its Eckeneinzug off, as the inner paper's padding does in the browser.
 */
export const InjectedContentBoxContext = createContext<ContentBox | undefined>(undefined);

/** Whether an inset keeps any spacing at all. */
const insetsAnything = ({ top, right, bottom, left }: CornerInset): boolean =>
    top > 0 || right > 0 || bottom > 0 || left > 0;

/** A length less the spacing on its two sides, rounded like a measurement; `undefined` stays. */
const shrunk = (length: number | undefined, before: number, after: number): number | undefined =>
    length === undefined ? undefined : Math.max(0, Math.round(length - before - after));

/**
 * The frame's side: measures the element the contents live in, unless the test scene injects a
 * box. Called by CollectionBase only.
 *
 * @param element - The frame's inner paper, `null` until it mounts.
 * @param inset - The Eckeneinzug per side, published next to the box (ADR-0125).
 * @param added - The padding the frame puts on `element` for the Eckeneinzug beyond the widget's
 * own: the measurement leaves it out already; an injected box — standing for the measurement
 * without Theme-Ecken — loses it here.
 * @returns The box to publish, referentially stable until its size or inset changes.
 */
export function useMeasuredContentBox(
    element: HTMLElement | null,
    inset: CornerInset = NO_CORNER_INSET,
    added: CornerInset = inset,
): ContentBox {
    const injected = useContext(InjectedContentBoxContext);
    const { width, height } = useElementDimensions(injected ? null : element);

    return useMemo(() => {
        if (!insetsAnything(inset)) {
            return injected ?? { width, height };
        }
        if (!injected) {
            return { width, height, inset };
        }
        return {
            width: shrunk(injected.width, added.left, added.right),
            height: shrunk(injected.height, added.top, added.bottom),
            inset,
        };
    }, [injected, width, height, inset, added]);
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
