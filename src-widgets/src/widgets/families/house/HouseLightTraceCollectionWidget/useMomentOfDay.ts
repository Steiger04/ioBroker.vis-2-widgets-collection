/**
 * The moment of the day the widget speaks of: now, or one the user has chosen, by hand or by playing the day.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/useMomentOfDay
 */
import { useEffect, useRef, useState } from 'react';

import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import type { Span } from './lightTrace';

/** How far playing goes on at a time, and after how many ms: the day in 13 seconds. */
const PLAYED = { step: 10 * MINUTE, after: 90 } as const;

/** What the user has chosen. */
interface Chosen {
    /** The moment; none: now. */
    readonly picked?: number;
    readonly playing: boolean;
}

/** Nothing: now. */
const NOW: Chosen = { playing: false };

/** A moment chosen; at the end of the day it is now again, and playing ends. */
const chosenAt = (at: number, end: number, playing = false): Chosen => (at < end ? { picked: at, playing } : NOW);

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
    const [{ picked, playing }, setChosen] = useState<Chosen>(NOW);
    // What was chosen stays while the day goes on, until it lies before it.
    const at = picked === undefined ? end : Math.max(picked, start);

    // The day goes on with every report: playing must not wait anew for its next step each time.
    const day = useRef({ start, end });
    useEffect(() => {
        day.current = { start, end };
    }, [start, end]);
    useEffect(() => {
        if (!playing) {
            return undefined;
        }
        const timer = setInterval(() => {
            const { start: from, end: to } = day.current;
            setChosen(({ picked: before = to }) => chosenAt(Math.max(before, from) + PLAYED.step, to, true));
        }, PLAYED.after);
        return () => clearInterval(timer);
    }, [playing]);

    return {
        at,
        isNow: picked === undefined,
        playing,
        pick: next => setChosen(chosenAt(next, end)),
        play: () => setChosen(chosenAt(picked === undefined ? start : at, end, true)),
        halt: () => setChosen({ picked, playing: false }),
        goOn: () => {
            const next = picked === undefined ? start : Math.min(at + HOUR, end);
            setChosen(chosenAt(next, end));
            return next;
        },
    };
}
