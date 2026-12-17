/**
 * The moment of the day the widget speaks of: now, or one the user has chosen, by hand or by playing the day.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/useMomentOfDay
 */
import { useEffect, useState } from 'react';

import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import type { Span } from './lightTrace';

/** How far playing goes on at a time, and after how many ms: the day in 13 seconds. */
const PLAYED = { step: 10 * MINUTE, after: 90 } as const;

/** The moment and what changes it. */
export interface MomentOfDay {
    readonly at: number;
    /** Whether it is now, and goes on with the clock. */
    readonly isNow: boolean;
    readonly playing: boolean;
    /** Chooses a moment; playing ends. */
    readonly pick: (at: number) => void;
    /** Plays the day from the moment on, from its start when that is now. */
    readonly play: () => void;
    readonly halt: () => void;
    /** Goes on by an hour; from now to the start of the day. Gives the moment. */
    readonly goOn: () => number;
}

/**
 * The moment of the day.
 *
 * @param span - The day.
 * @param span.start - Its start.
 * @param span.end - Its end: now.
 * @returns The moment and what changes it.
 */
export function useMomentOfDay({ start, end }: Span): MomentOfDay {
    /** The moment chosen; none: now. */
    const [picked, setPicked] = useState<number>();
    const [playing, setPlaying] = useState(false);
    // What was chosen stays while the day goes on, until it lies before it.
    const at = picked === undefined ? end : Math.max(picked, start);
    const goTo = (next: number): void => setPicked(next < end ? next : undefined);

    useEffect(() => {
        if (!playing) {
            return undefined;
        }
        const timer = setTimeout(() => {
            const next = at + PLAYED.step;
            setPicked(next < end ? next : undefined);
            setPlaying(next < end);
        }, PLAYED.after);
        return () => clearTimeout(timer);
    }, [playing, at, end]);

    return {
        at,
        isNow: picked === undefined,
        playing,
        pick: next => {
            setPlaying(false);
            goTo(next);
        },
        play: () => {
            goTo(picked === undefined ? start : at);
            setPlaying(true);
        },
        halt: () => setPlaying(false),
        goOn: () => {
            const next = picked === undefined ? start : Math.min(at + HOUR, end);
            goTo(next);
            return next;
        },
    };
}
