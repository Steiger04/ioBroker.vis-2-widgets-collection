/**
 * What a widget of the date-and-time family shows where a value is missing: one rule for all its parts.
 *
 * @module lib/datetime/missing
 * @remarks
 * 1. Not set ({@link isNotSet}): the part is not there and leaves its room to the others.
 * 2. Set, but without a usable value: the part keeps its room and says so („–“), or the clock would jump.
 * 3. Still loading: the part keeps its room and stays empty, so nothing flashes up. The host cannot tell
 *    a value that has not arrived from one that does not exist, so after {@link PATIENCE} it is missing.
 *
 * A widget waits once ({@link useReported}, above its size stages), not each part for itself: a part that
 * is drawn later, as in the Mini-Dialog, must not start to wait again.
 */
import { useEffect, useState } from 'react';

/** How long a value may take, in ms. */
export const PATIENCE = 5000;

/** A value that may be missing: `undefined` while it can still arrive, `null` once it counts as missing. */
export type Reported<T> = T | undefined | null;

/**
 * Whether the user has not set a setting. A binding counts as set, even one that delivers an empty text.
 *
 * @param value - The setting as the widget reads it.
 * @param stored - The setting as the project stores it.
 * @returns Whether it is not set.
 */
export const isNotSet = (value: unknown, stored: unknown): boolean =>
    (value ?? '') === '' && (typeof stored !== 'string' || stored === '');

/**
 * Whether a binding delivers nothing: the host writes the missing value as a text.
 *
 * @param value - The setting as the widget reads it.
 * @returns Whether there is no value in it.
 */
export const isWithoutValue = (value: unknown): boolean =>
    [undefined, null, '', 'undefined', 'null'].some(one => one === value);

/**
 * Waits for the value of something that is set.
 *
 * @param value - The value; `undefined` while there is none one can use.
 * @returns The value, or whether it is still awaited.
 */
export function useReported<T>(value: T | undefined): Reported<T> {
    const waiting = value === undefined;
    const [missing, setMissing] = useState(false);

    useEffect(() => {
        if (!waiting) {
            return undefined;
        }
        const timer = setTimeout(() => setMissing(true), PATIENCE);
        return () => {
            clearTimeout(timer);
            setMissing(false);
        };
    }, [waiting]);

    return value ?? (missing ? null : undefined);
}
