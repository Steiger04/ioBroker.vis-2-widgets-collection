/**
 * The stored shape of a house type's list entries (ADR-0121 with its Nachtrag 2026-11-28): entry n
 * is the numbered binding of a subset, counted by `eintragAnzahl`; the valves refer to it by
 * `ventil{m}Zone`.
 *
 * @module lib/heating/entryListShape
 * @remarks
 * The keys of entry n: per Bedeutung of the subset its id field and stored object, its
 * Wertezuordnung where it has one ({@link meaningKeys}), then Bezeichnung and Unterzeile
 * ({@link headerKeys}). The valves are no keys of an entry — a clone takes none, a removed entry
 * leaves its valves without zone — but their zone reference follows the entry's number.
 */
import { ENTRY_LIST, headerKeys, MEANINGS, meaningKeys, VALVE_LIST } from './meaningCatalog';
import { valveKeys } from './valveListShape';

import type { MeaningSubset } from './meaningCatalog';
import type { NumberedList } from './numberedList';

/**
 * Every stored key of entry n of a subset.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @param n - The entry number (1-based).
 * @returns The keys, in the same order for every n.
 */
export const entryKeysOf = (subset: MeaningSubset, n: number): string[] => [
    ...subset.meanings.flatMap(field => {
        const keys = meaningKeys(field, n);
        return MEANINGS[field].mapping ? [keys.field, keys.object, keys.mapping] : [keys.field, keys.object];
    }),
    ...Object.values(headerKeys(n)),
];

/**
 * The list entries of a house type as a numbered list.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @returns The list: counter `eintragAnzahl`, limit 99, the entry's keys, the valves' zone as
 *   reference.
 */
export const entryListOf = (subset: MeaningSubset): NumberedList => ({
    counter: ENTRY_LIST.counter,
    max: ENTRY_LIST.max,
    keysOf: n => entryKeysOf(subset, n),
    references: { counter: VALVE_LIST.counter, keyOf: m => valveKeys(m).zone },
});
