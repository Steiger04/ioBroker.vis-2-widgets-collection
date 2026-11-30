/**
 * The type declaration of a heating type: what it binds, declared once (ADR-0121 Nachtrag
 * 2026-11-30, K3).
 *
 * @module lib/heating/typeDeclaration
 * @remarks
 * A heating type states its main Bedeutung with the subset it binds — its own for a single-binding
 * type, each entry's for a Haus-Typ, whose list declaration (`lib/heating/entryListShape`) the type
 * declaration then carries —, whether its valves carry their Ventilzustand, and its notice when
 * what it needs is missing. Three things derive from it:
 * - its fields: the valve list offers the Ventilzustand exactly where the declaration says
 *   (`heatingValveListFields` / `heatingValveBaseFields` take the declaration as their options);
 * - its Lese-Naht ({@link typePickFieldsOf}): the entries' numbered Bedeutungen up to the counter
 *   and every counted valve's Ventilzustand, which the widget class hands `Generic`;
 * - its notice ({@link typeNoticeKey}), which its frame shows instead of the content.
 *
 * The declaration lives beside the type's fields (`lib/heating/<type>Fields`): the class only reads
 * it, and tests need no class.
 */
import { meaningKeys } from './meaningCatalog';
import { numberedMeaningPickFields } from './meaningPick';
import { numberedListCountOf } from './numberedList';
import { valveStatePickFields } from './valveListShape';
import { boundIdOf } from './zoneReading';

import type { EntryListDeclaration } from './entryListShape';
import type { MeaningSubset } from './meaningCatalog';
import type { DataPickFields, OidPickField } from '../pickedWidgetData';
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
     * its list has no entry — where left out.
     */
    readonly unboundWhen?: UnboundRule;
    /** Whether each valve carries its Ventilzustand; it does where left out. */
    readonly valveState?: boolean;
}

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
 * The notice of a type for its data: its own text while it lacks what it needs.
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
    const { unbound } = declaration;
    return unbound.when(data, entry) ? unbound.text : undefined;
}
