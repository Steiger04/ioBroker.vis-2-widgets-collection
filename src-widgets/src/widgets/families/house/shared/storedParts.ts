/**
 * Reading the small parts of the stored device list (ADR-0147), each by the Rückfall-Regel (ADR-0115): what can not be
 * used reads as unset.
 *
 * @module widgets/families/house/shared/storedParts
 * @remarks
 * Only `deviceList` and what it reads with use it. Pure.
 */
import type { MappingShape } from '@/widgets/families/shared/valueMapping';

/**
 * A stored text.
 *
 * @param stored - What is stored.
 * @returns The text without the space around it; empty for anything else.
 */
export const textOf = (stored: unknown): string => (typeof stored === 'string' ? stored.trim() : '');

/**
 * A stored id of a data point.
 *
 * @param stored - What is stored.
 * @returns The id; empty for a pattern, which names many.
 */
export const oidOf = (stored: unknown): string => {
    const oid = textOf(stored);
    return oid.includes('*') ? '' : oid;
};

/**
 * A key with its value where there is one.
 *
 * @param key - The key.
 * @param value - The value.
 * @returns An object to spread: without the key for `undefined` and the empty text.
 */
export const given = <K extends string, V>(key: K, value: V | undefined | ''): Partial<Record<K, V>> =>
    value === undefined || value === '' ? {} : ({ [key]: value } as Partial<Record<K, V>>);

/**
 * The shape of the Wertezuordnung of neutral states.
 *
 * @param keys - The states.
 * @returns The shape.
 */
export const shapeOf = <Key extends string>(keys: readonly Key[]): MappingShape<Key> => ({ keys, additions: [] });
