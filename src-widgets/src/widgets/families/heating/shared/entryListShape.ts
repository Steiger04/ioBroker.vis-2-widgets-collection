/**
 * The stored shape of a house type's list entries (ADR-0121 with its Nachtrag 2026-11-28): entry n
 * is the numbered binding of a subset, counted by `eintragAnzahl`; the valves refer to it by
 * `ventil{m}Zone`.
 *
 * @module widgets/families/heating/shared/entryListShape
 * @remarks
 * The keys of entry n: per Bedeutung of the subset its id field and stored object, its
 * Wertezuordnung where it has one ({@link meaningKeys}), then Bezeichnung and Unterzeile
 * ({@link headerKeys}). The valves are no keys of an entry — a clone takes none, a removed entry
 * leaves its valves without zone — but their zone reference follows the entry's number.
 *
 * A Haus-Typ declares its list once ({@link EntryListDeclaration}, ADR-0121 Nachtrag 2026-11-29):
 * subset and counter, from which both its panel fields (`heatingEntryListFields`) and its
 * data-dependent Lese-Naht (`numberedMeaningPickFields`) are built. What makes its entries Heizzonen
 * is part of the declaration too, not of the list editor (ADR-0121 Nachtrag 2026-11-29, stage 3):
 * the valves' zone reference, the name of an entry without a Bezeichnung, the list's panel label and
 * the reading of an entry — a list of devices declares its own ({@link EntryListOptions}).
 */
import { ZONE_NAME } from './entryName';
import { ENTRY_LIST, headerKeys, MEANINGS, meaningKeys, VALVE_LIST } from './meaningCatalog';
import { countUnder } from '@/widgets/families/shared/numberedList';
import { valveKeys } from './valveListShape';
import { readZone } from './zoneReading';

import type { MeaningSubset } from './meaningCatalog';
import type { NumberedList } from '@/widgets/families/shared/numberedList';
import type { StateValues, ZoneReading } from './zoneReading';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** The panel label of a list of Heizzonen. */
const ZONES_LABEL = 'heating_eintraege';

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
 * Reads entry n of a list: the Heizzonen-Lesung of a zone, the Gerätelesung of a device.
 *
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param values - The host's values map.
 * @param entry - The entry number.
 */
export type EntryReader<Reading> = (data: WidgetData, values: StateValues, entry: number) => Reading;

/** A Haus-Typ's list, declared once: what each entry offers and how the entries are stored. */
export interface EntryListDeclaration<Reading = ZoneReading> {
    /** The Bedeutungen each entry offers. */
    readonly subset: MeaningSubset;
    /** The stored list: counter, limit, the keys of an entry and the references that follow it. */
    readonly list: NumberedList;
    /** The translation key of the name of an entry without a Bezeichnung, its number as `%s`. */
    readonly defaultName: string;
    /** The translation key of the list's label in the panel: what its entries are. */
    readonly listLabel: string;
    /** Reads entry n. */
    readonly readEntry: EntryReader<Reading>;
}

/**
 * The parameters of one list editor: the type's list declaration (the detail shows the binding of
 * its subset) and the editor's options.
 */
export interface EntryListSpec extends EntryListDeclaration<unknown> {
    /** The entries own the valves (`ventil{m}Zone`): the list shows the valves without a zone. */
    readonly valves: boolean;
    /** Each listed valve carries its Ventilzustand (the type's declaration). */
    readonly valveState: boolean;
}

/** The props vis-2 hands a list editor field (custom-field contract), plus the editor's spec. */
export interface EntryListFieldProps {
    /** The editor's parameters. */
    readonly spec: EntryListSpec;
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    readonly data: WidgetData;
    /** Writes one patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** What makes a list's entries what they are: Heizzonen where left out. */
export interface EntryListOptions<Reading> {
    /** The translation key of an entry's default name, its number as `%s`; „Heizzone n“ where left out. */
    readonly defaultName?: string;
    /** The translation key of the list's label in the panel; „Heizzonen“ where left out. */
    readonly listLabel?: string;
    /** The valves refer to an entry by `ventil{m}Zone`, which follows its number; on where left out. */
    readonly valveZone?: boolean;
    /** Reads entry n; the Heizzonen-Lesung where left out. */
    readonly readEntry?: EntryReader<Reading>;
}

/**
 * The list declaration of a Haus-Typ whose entries are Heizzonen.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @returns The subset with its list — counter `eintragAnzahl`, limit 99, the entry's keys
 *   ({@link entryKeysOf}), the valves' zone as reference —, „Heizzone n“ as default name,
 *   „Heizzonen“ as panel label and the Heizzonen-Lesung as entry reading.
 */
export function entryListDeclarationOf(subset: MeaningSubset): EntryListDeclaration;
/**
 * The list declaration of a Haus-Typ whose entries offer a subset and read in their own way.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @param options - What makes the entries what they are; see {@link EntryListOptions}.
 * @returns The subset with its list (the valves' zone as reference where they refer to the
 *   entries), its default name and its entry reading.
 */
export function entryListDeclarationOf<Reading>(
    subset: MeaningSubset,
    options: EntryListOptions<Reading> & { readonly readEntry: EntryReader<Reading> },
): EntryListDeclaration<Reading>;
/**
 * The list declaration of a Haus-Typ whose entries are Heizzonen with their own options.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @param options - Default name and zone reference; see {@link EntryListOptions}.
 * @returns The declaration with the Heizzonen-Lesung as entry reading.
 */
export function entryListDeclarationOf(
    subset: MeaningSubset,
    options: Omit<EntryListOptions<ZoneReading>, 'readEntry'>,
): EntryListDeclaration;
export function entryListDeclarationOf(
    subset: MeaningSubset,
    {
        defaultName = ZONE_NAME,
        listLabel = ZONES_LABEL,
        valveZone = true,
        readEntry = readZone,
    }: EntryListOptions<unknown> = {},
): EntryListDeclaration<unknown> {
    return {
        subset,
        list: {
            counter: ENTRY_LIST.counter,
            max: ENTRY_LIST.max,
            keysOf: n => entryKeysOf(subset, n),
            ...(valveZone ? { references: { counter: VALVE_LIST.counter, keyOf: m => valveKeys(m).zone } } : {}),
        },
        defaultName,
        listLabel,
        readEntry,
    };
}

/**
 * The number of list entries a widget stores: the counter `eintragAnzahl`, within 0…99 (the host
 * subscribes up to two trailing digits).
 *
 * @param data - The widget data.
 * @returns The counted entries.
 */
export const entryCountOf = (data: WidgetData): number => countUnder(data, ENTRY_LIST.counter, ENTRY_LIST.max);
