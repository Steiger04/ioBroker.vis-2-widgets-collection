/**
 * Keeps a tap from something it was not meant for: what stands at its place now came there only a moment ago (ADR-0147,
 * guard rail „the front door never opens unintentionally“).
 *
 * @module widgets/families/house/shared/useStrayTaps
 * @remarks
 * What stands at a place changes when a device reports, and that may be between the two taps of a double tap or while
 * the finger is down. So for {@link REPEAT_MS} after a change nothing there takes a tap, and a finger that was down
 * before it has to come again. A tap that comes too early starts that time anew: a row of quick taps, or a key that is
 * held, is one tap with its echoes, however long it goes on.
 */
import { useLayoutEffect, useRef, type MouseEvent } from 'react';

import { REPEAT_MS } from './tapPace';

/** What a place shows that has only just appeared: nothing anyone has seen. */
const APPEARING = Symbol('appearing');

/** How a place takes its taps. */
export interface StrayTapOptions {
    /** Whether it takes none at first either: it appears under the finger. */
    readonly fromStart?: boolean;
    /** Whether a key always counts: it meets what has the focus, wherever that has moved. */
    readonly keysCount?: boolean;
}

/** What the element around the place listens to. */
export interface StrayTapGuard {
    readonly onPointerDownCapture: () => void;
    readonly onClickCapture: (event: MouseEvent) => void;
}

/**
 * Guards a place.
 *
 * @param shows - What stands there, none where there is nothing to do: as long as it is the same, every tap counts.
 * @param options - How it takes its taps.
 * @param options.fromStart - Whether it takes none at first either.
 * @param options.keysCount - Whether a key always counts.
 * @returns The listeners for the element around it.
 */
export function useStrayTaps(
    shows: string | undefined,
    { fromStart = false, keysCount = false }: StrayTapOptions = {},
): StrayTapGuard {
    const shown = useRef(fromStart ? APPEARING : shows);
    const quietSince = useRef(-Infinity);
    /** What stood there when the finger came down; none while no finger is down. */
    const aimedAt = useRef<{ readonly shows: string | undefined }>(undefined);
    useLayoutEffect(() => {
        if (shown.current !== shows) {
            shown.current = shows;
            quietSince.current = performance.now();
        }
    }, [shows]);
    return {
        onPointerDownCapture: () => {
            aimedAt.current = { shows };
        },
        onClickCapture: event => {
            // A key clicks without `detail`.
            const byFinger = event.detail > 0;
            const aimed = byFinger ? aimedAt.current : undefined;
            aimedAt.current = undefined;
            if (keysCount && !byFinger) {
                return;
            }
            const now = performance.now();
            const tooEarly = now - quietSince.current < REPEAT_MS;
            if (tooEarly) {
                quietSince.current = now;
            }
            if (tooEarly || (aimed && aimed.shows !== shows)) {
                event.preventDefault();
                event.stopPropagation();
            }
        },
    };
}
