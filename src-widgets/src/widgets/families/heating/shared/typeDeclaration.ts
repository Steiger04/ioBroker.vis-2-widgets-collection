/**
 * The type declaration of a heating type: what it binds, declared once (ADR-0121 Nachtrag
 * 2026-11-30, K3).
 *
 * @module widgets/families/heating/shared/typeDeclaration
 * @remarks
 * A heating type states its main Bedeutung with the subset it binds — its own for a single-binding
 * type, each entry's for a Haus-Typ, whose list declaration (`widgets/families/heating/shared/entryListShape`) the type
 * declaration then carries —, whether its valves carry their Ventilzustand, and its notice when
 * what it needs is missing. Three things derive from it:
 * - its fields: the valve list offers the Ventilzustand exactly where the declaration says
 *   (`heatingValveListFields` / `heatingValveBaseFields` take the declaration as their options);
 * - its Lese-Naht ({@link typePickFieldsOf}): the entries' numbered Bedeutungen up to the counter
 *   and every counted valve's Ventilzustand, which the widget class hands `Generic`;
 * - its notice ({@link typeNoticeKey}), which its frame shows instead of the content — the family
 *   rule of ADR-0123 Nr. 5 (Nachtrag 2026-11-30): while the type lacks what it needs, its own
 *   unbound text; while the data point of a single-binding type's main Bedeutung has a value type the
 *   Bedeutung does not take, the Bedeutung's wrong-type text from the catalogue (Soll and Ist have
 *   one, the reachability takes every type and has none).
 *
 * The declaration lives beside the type's fields (`widgets/families/heating/shared/<type>Fields`): the class only reads
 * it, and tests need no class.
 */
import { MEANINGS, meaningKeys } from './meaningCatalog';
import { numberedMeaningPickFields } from './meaningPick';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { valveStatePickFields } from './valveListShape';
import { boundIdOf, readField } from './zoneReading';

import type { AllowedType } from '@/core/state/allowedOidTypes';
import type { EntryListDeclaration } from './entryListShape';
import type { MeaningSubset } from './meaningCatalog';
import type { StoredMeaningObject } from './zoneReading';
import type { DataPickFields, OidPickField } from '@/core/fields/pickedWidgetData';
import type { WidgetData } from '@iobroker/types-vis-2';

/**
 * When a type lacks what it needs.
 *
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param entry - The entry number of the binding; none for the unnumbered binding.
 */
export type UnboundRule = (data: WidgetData, entry?: number) => boolean;

/** A heating type, declared once. */
export interface HeatingTypeDeclaration {
    /**
     * The Bedeutungen it binds with its main Bedeutung (`subset.main`): a single-binding type's own,
     * a Haus-Typ's per entry (its list's subset).
     */
    readonly subset: MeaningSubset;
    /** A Haus-Typ's list of entries; none for a single-binding type. */
    readonly entries?: EntryListDeclaration<unknown>;
    /**
     * Whether each valve carries its Ventilzustand (ADR-0119 Nachtrag 2026-11-29): its fields offer
     * it and its Lese-Naht reads it, or neither does.
     */
    readonly valveState: boolean;
    /** The notice its frame shows when what it needs is missing. */
    readonly unbound: {
        /** The translation key of the notice: it says what the type needs. */
        readonly text: string;
        /** When the type lacks it. */
        readonly when: UnboundRule;
    };
}

/** What a type declares beside its binding. */
export interface HeatingTypeOptions {
    /** The translation key of its notice when what it needs is missing. */
    readonly unboundNotice: string;
    /**
     * When it lacks that: a single-binding type when its main Bedeutung has no id, a Haus-Typ when
     * its list has no entry — where left out. A type whose content needs the main Bedeutung's object
     * declares {@link mainObjectMissing}.
     */
    readonly unboundWhen?: UnboundRule;
    /** Whether each valve carries its Ventilzustand; it does where left out. */
    readonly valveState?: boolean;
}

/**
 * The object of a single-binding type's main Bedeutung, as the widget reads it: the stored object
 * (from the pick or the Lese-Naht) that belongs to its id. None without an id, while the Lese-Naht
 * still loads it, and for an id the object database does not know or the pick refuses — as the
 * frame reads its own OID.
 *
 * @param subset - The Bedeutungen the type binds.
 * @param data - The widget data as the widget reads it.
 * @param entry - The entry number of the binding; none for the unnumbered binding.
 * @returns The object; none while there is no usable one.
 */
function mainObjectOf(subset: MeaningSubset, data: WidgetData, entry?: number): StoredMeaningObject | undefined {
    const keys = meaningKeys(subset.main, entry);
    const id = boundIdOf(data, keys.field);
    // Only the object is read: no values (the frame asks before any value is reported).
    const { object } = readField(data, {}, keys, undefined);
    return id !== undefined && object._id === id ? object : undefined;
}

/**
 * The unbound rule of a single-binding type whose content needs its main Bedeutung's object (the
 * Raumthermostat draws its set-point from it): it lacks what it needs while there is no usable object
 * ({@link mainObjectOf}) — also while the Lese-Naht still loads it.
 *
 * @param subset - The Bedeutungen the type binds.
 * @returns The rule for {@link HeatingTypeOptions.unboundWhen}.
 */
export const mainObjectMissing =
    (subset: MeaningSubset): UnboundRule =>
    (data, entry) =>
        mainObjectOf(subset, data, entry) === undefined;

/**
 * Declares a single-binding type.
 *
 * @param subset - The Bedeutungen it binds, unnumbered.
 * @param options - See {@link HeatingTypeOptions}.
 * @returns The declaration.
 */
export function singleTypeDeclarationOf(subset: MeaningSubset, options: HeatingTypeOptions): HeatingTypeDeclaration {
    const { unboundNotice, valveState = true } = options;
    const when =
        options.unboundWhen ??
        ((data: WidgetData, entry?: number): boolean =>
            boundIdOf(data, meaningKeys(subset.main, entry).field) === undefined);
    return { subset, valveState, unbound: { text: unboundNotice, when } };
}

/**
 * Declares a Haus-Typ.
 *
 * @param entries - Its list declaration: what each entry offers and how the entries are stored.
 * @param options - See {@link HeatingTypeOptions}.
 * @returns The declaration with the list's subset.
 */
export function houseTypeDeclarationOf(
    entries: EntryListDeclaration<unknown>,
    options: HeatingTypeOptions,
): HeatingTypeDeclaration {
    const { unboundNotice, valveState = true } = options;
    const when = options.unboundWhen ?? ((data: WidgetData): boolean => numberedListCountOf(entries.list, data) === 0);
    return { subset: entries.subset, entries, valveState, unbound: { text: unboundNotice, when } };
}

/**
 * The Lese-Naht a type builds from its data: its entries' numbered Bedeutungen up to the counter
 * (`numberedMeaningPickFields`, ADR-0121 Nachtrag 2026-11-28) and, where its valves carry it, every
 * counted valve's Ventilzustand. A single-binding type's own Bedeutungen read through their declared
 * id fields, not through this.
 *
 * @param declaration - The type declaration.
 * @returns What the widget class hands `Generic` as `dataPickFieldsOf`.
 */
export function typePickFieldsOf(declaration: HeatingTypeDeclaration): DataPickFields {
    const { entries, valveState } = declaration;
    const entryFields = entries ? numberedMeaningPickFields(entries) : undefined;
    return (data: WidgetData): OidPickField[] => [
        ...(entryFields?.(data) ?? []),
        ...(valveState ? valveStatePickFields(data) : []),
    ];
}

/**
 * The notice of a type for its data, by the family rule: its own text while it lacks what it needs;
 * for a single-binding type, then, the wrong-type text of its main Bedeutung while the object of that
 * data point has a value type the Bedeutung does not take. A Haus-Typ's entries bring no notice of
 * their own.
 *
 * @param declaration - The type declaration.
 * @param data - The widget data as the widget reads it.
 * @param entry - The entry number of the binding; none for the unnumbered binding.
 * @returns The translation key of the notice; none while the type has what it needs.
 */
export function typeNoticeKey(
    declaration: HeatingTypeDeclaration,
    data: WidgetData,
    entry?: number,
): string | undefined {
    const { unbound, entries, subset } = declaration;
    if (unbound.when(data, entry)) {
        return unbound.text;
    }
    const { valueTypes, wrongTypeNotice } = MEANINGS[subset.main];
    if (entries || wrongTypeNotice === undefined) {
        return undefined;
    }
    // Without a usable object — while the Lese-Naht loads it — nothing says the type is wrong.
    const object = mainObjectOf(subset, data, entry);
    return object === undefined || valueTypes.includes(object.type as AllowedType) ? undefined : wrongTypeNotice;
}
