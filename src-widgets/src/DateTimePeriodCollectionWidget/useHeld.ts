/**
 * A value a handler holds for a later handler of the same gesture, between two renders: what a press or hold of a ±
 * has stepped to until it ends (ADR-0136 Nr. 4).
 *
 * @module DateTimePeriodCollectionWidget/useHeld
 */
import { useMemo, useRef } from 'react';

/** A value a handler holds for a later handler of the same gesture, between two renders. */
export interface Held<T> {
    readonly hold: (value: T) => void;
    readonly peek: () => T | undefined;
    /** The value, and it is let go. */
    readonly take: () => T | undefined;
}

/**
 * A value a press of a ± holds until its end: the press and its release may come before the next render.
 *
 * @returns The holder, the same over the renders.
 */
export function useHeld<T>(): Held<T> {
    const held = useRef<T | undefined>(undefined);
    return useMemo(
        () => ({
            hold: (value: T) => {
                held.current = value;
            },
            peek: () => held.current,
            take: () => {
                const value = held.current;
                held.current = undefined;
                return value;
            },
        }),
        [],
    );
}
