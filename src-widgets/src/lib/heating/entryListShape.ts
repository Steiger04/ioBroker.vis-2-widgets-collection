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
 *
 * A Haus-Typ declares its list once ({@link EntryListDeclaration}, ADR-0121 Nachtrag 2026-11-29):
 * subset and counter, from which both its panel fields (`heatingEntryListFields`) and its
 * data-dependent Lese-Naht (`numberedMeaningPickFields`) are built.
 */
import { ENTRY_LIST, headerKeys, MEANINGS, meaningKeys, VALVE_LIST } from './meaningCatalog';
import { countUnder } from './numberedList';
import { valveKeys } from './valveListShape';

import type { MeaningSubset } from './meaningCatalog';
import type { NumberedList } from './numberedList';
import type { WidgetData } from '@iobroker/types-vis-2';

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

/** A Haus-Typ's list, declared once: what each entry offers and how the entries are stored. */
export interface EntryListDeclaration {
    /** The Bedeutungen each entry offers. */
    readonly subset: MeaningSubset;
    /** The stored list: counter, limit, the keys of an entry and the references that follow it. */
    readonly list: NumberedList;
}

/**
 * The list declaration of a Haus-Typ whose entries offer a subset.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @returns The subset with its list ({@link entryListOf}).
 */
export const entryListDeclarationOf = (subset: MeaningSubset): EntryListDeclaration => ({
    subset,
    list: entryListOf(subset),
});

/**
 * The number of list entries a widget stores: the counter `eintragAnzahl`, within 0…99 (the host
 * subscribes up to two trailing digits).
 *
 * @param data - The widget data.
 * @returns The counted entries.
 */
export const entryCountOf = (data: WidgetData): number => countUnder(data, ENTRY_LIST.counter, ENTRY_LIST.max);
