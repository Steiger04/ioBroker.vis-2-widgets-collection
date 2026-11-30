/**
 * A counted list of numbered entries in the widget data — a Nummernliste — its edits as vis-2
 * patches and its signature (ADR-0121 with its Nachträge 2026-11-28: renumbering, cloning, and
 * 2026-11-29: one declaration per list, one signature).
 *
 * @module lib/heating/numberedList
 * @remarks
 * Entry n stores its keys with its number (`soll3`, `soll3Object`, `bezeichnung3`), counted by one
 * counter. The list knows nothing of a type: it is parameterised by the counter, the limit, the
 * keys of entry n and, optionally, the keys elsewhere that hold an entry number and must follow it
 * (the zone reference `ventil{m}Zone` of the valves).
 *
 * Every edit is exactly one patch (`null` deletes a key, a missing key keeps its value — the vis-2
 * custom-field contract): the positions whose entry changes get every key of their new entry, a
 * key the new entry lacks as a deletion; positions behind the new end lose every key; references
 * follow their entry, and a reference to a removed entry is deleted. Optional keys of an entry (a
 * companion added later, such as a valve's Ventilzustand) move the same way but enter the patch only
 * where the data holds them, at the old or the new place — a list without them writes as before.
 */
import optionalNumber from '../helper/optionalNumber';
import { assignStateRowPatch } from '../stateRows';

import type { WidgetData } from '@iobroker/types-vis-2';

/** Keys elsewhere in the data that hold an entry number (a valve's zone). */
export interface NumberedReferences {
    /** The counter of the referring list. */
    readonly counter: string;
    /** The key of reference m (1-based) that holds an entry number. */
    readonly keyOf: (m: number) => string;
}

/** A counted list of numbered entries. */
export interface NumberedList {
    /** The counter. */
    readonly counter: string;
    /** The most entries the list holds. */
    readonly max: number;
    /** Every stored key of entry n (1-based), in the same order for every n. */
    readonly keysOf: (n: number) => readonly string[];
    /**
     * The optional keys of entry n, in the same order for every n: they move with the entry like
     * {@link keysOf}, but an edit writes one only where the data holds it at its old or new place.
     */
    readonly optionalKeysOf?: (n: number) => readonly string[];
    /** The references that follow an entry's number. */
    readonly references?: NumberedReferences;
}

/** One edit of the list. */
export type NumberedListEdit =
    | { readonly kind: 'add' }
    | { readonly kind: 'remove'; readonly entry: number }
    | { readonly kind: 'move'; readonly entry: number; readonly to: number }
    | { readonly kind: 'clone'; readonly entry: number };

/**
 * A count stored under a counter, as a whole number within 0…max — every counted list of the
 * heating family reads its counter so (`eintragAnzahl`, `ventilAnzahl`).
 *
 * @param data - The widget data.
 * @param counter - The counter's key.
 * @param max - The most the list holds.
 * @returns The count; anything that is no number reads as 0.
 */
export const countUnder = (data: WidgetData, counter: string, max: number): number =>
    Math.min(max, Math.max(0, Math.trunc(optionalNumber(data[counter]) ?? 0)));

/**
 * The number of entries a widget stores: the counter, within 0…max.
 *
 * @param list - The list.
 * @param data - The widget data.
 * @returns The counted entries.
 */
export const numberedListCountOf = (list: NumberedList, data: WidgetData): number =>
    countUnder(data, list.counter, list.max);

/**
 * The list of one widget as a comparable text: the count, every key of every entry and every
 * reference — what an edit writes. One patch goes into every selected widget, so a list editor
 * locks its edits while the selected widgets' signatures differ.
 *
 * @param list - The list.
 * @param data - The widget data.
 * @returns The text.
 */
export const numberedListSignature = (list: NumberedList, data: WidgetData): string => {
    const count = numberedListCountOf(list, data);
    const keys = Array.from({ length: count }, (_, i) => [
        ...list.keysOf(i + 1),
        ...(list.optionalKeysOf?.(i + 1) ?? []),
    ]).flat();
    const { references } = list;
    if (references) {
        const referring = countUnder(data, references.counter, list.max);
        keys.push(references.counter, ...Array.from({ length: referring }, (_, i) => references.keyOf(i + 1)));
    }
    return JSON.stringify([count, keys.map(key => data[key] ?? null)]);
};

/**
 * Whether the selected widgets hold different lists ({@link numberedListSignature}): the lock of
 * every edit of the list, as one patch goes into all of them.
 *
 * @param list - The list.
 * @param widgets - The stored data of every selected widget.
 * @returns `true` while two of them differ.
 */
export const numberedListsDiffer = (list: NumberedList, widgets: readonly WidgetData[]): boolean =>
    widgets.length > 1 && new Set(widgets.map(one => numberedListSignature(list, one))).size > 1;

/** The entries 1…count as old numbers, in order. */
const identity = (count: number): (number | undefined)[] => Array.from({ length: count }, (_, i) => i + 1);

/**
 * The new order of an edit: per new position the old entry it holds (`undefined`: a new, empty
 * entry); `null` when the edit is refused.
 */
const orderAfter = (edit: NumberedListEdit, count: number, max: number): (number | undefined)[] | null => {
    const order = identity(count);
    const exists = (n: number): boolean => Number.isInteger(n) && n >= 1 && n <= count;
    switch (edit.kind) {
        case 'add':
            return count < max ? [...order, undefined] : null;
        case 'remove':
            return exists(edit.entry) ? order.filter(n => n !== edit.entry) : null;
        case 'clone':
            if (!exists(edit.entry) || count >= max) {
                return null;
            }
            order.splice(edit.entry, 0, edit.entry);
            return order;
        case 'move':
            if (!exists(edit.entry) || !exists(edit.to) || edit.to === edit.entry) {
                return null;
            }
            order.splice(edit.entry - 1, 1);
            order.splice(edit.to - 1, 0, edit.entry);
            return order;
    }
};

/**
 * The patch of one edit of the list.
 *
 * @param list - The list.
 * @param data - The widget data; read only.
 * @param edit - The edit.
 * @returns The vis-2 patch (`null` deletes a key); `null` when the edit is refused (an entry that
 *   does not exist, a move beyond the list, an add or clone at the limit).
 */
export const numberedListPatch = (list: NumberedList, data: WidgetData, edit: NumberedListEdit): WidgetData | null => {
    const count = numberedListCountOf(list, data);
    const order = orderAfter(edit, count, list.max);
    if (!order) {
        return null;
    }
    const patch: WidgetData = { [list.counter]: order.length };
    order.forEach((old, index) => {
        const position = index + 1;
        if (old === position) {
            return;
        }
        const target = list.keysOf(position);
        const source = old === undefined ? undefined : list.keysOf(old);
        target.forEach((key, i) => {
            patch[key] = source ? (data[source[i]] ?? null) : null;
        });
        const optionalTarget = list.optionalKeysOf?.(position) ?? [];
        const optionalSource = old === undefined ? undefined : list.optionalKeysOf?.(old);
        optionalTarget.forEach((key, i) => {
            const value: unknown = optionalSource ? data[optionalSource[i]] : undefined;
            if (value !== undefined && value !== null) {
                patch[key] = value;
            } else if (data[key] !== undefined && data[key] !== null) {
                patch[key] = null;
            }
        });
    });
    for (let position = order.length + 1; position <= count; position++) {
        for (const key of list.keysOf(position)) {
            patch[key] = null;
        }
        for (const key of list.optionalKeysOf?.(position) ?? []) {
            if (data[key] !== undefined && data[key] !== null) {
                patch[key] = null;
            }
        }
    }
    const { references } = list;
    if (references) {
        // The first place of an old entry is its own: a clone's copy holds no reference.
        const numberOf = (old: number): number | undefined => {
            const index = order.indexOf(old);
            return index < 0 ? undefined : index + 1;
        };
        const referring = countUnder(data, references.counter, Number.MAX_SAFE_INTEGER);
        for (let m = 1; m <= referring; m++) {
            const key = references.keyOf(m);
            const old = optionalNumber(data[key]);
            if (old === undefined || !Number.isInteger(old) || old < 1 || old > count) {
                continue;
            }
            const next = numberOf(old);
            if (next !== old) {
                patch[key] = next ?? null;
            }
        }
    }
    return patch;
};

/** The adds of a multi-pick: one patch, the data it leaves, and which new entry got which item. */
export interface NumberedListAppend<T> {
    /** The one patch of every add (the counter and every key of the new entries). */
    readonly patch: WidgetData;
    /** The data with the patch applied: the new numbers cleared of what a former entry left there. */
    readonly cleared: WidgetData;
    /** Per item that found room, its new entry number, in order. */
    readonly added: readonly { readonly entry: number; readonly item: T }[];
}

/**
 * Appends one new, empty entry per item, as the adds of the list would one after another; at the
 * list's limit the items beyond it are left out.
 *
 * @param list - The list.
 * @param data - The widget data; read only.
 * @param items - What each new entry is for (a picked id), in the order the entries get.
 * @returns The patch, the cleared data and the new entries.
 */
export const numberedListAppend = <T>(
    list: NumberedList,
    data: WidgetData,
    items: readonly T[],
): NumberedListAppend<T> => {
    const cleared: WidgetData = { ...data };
    const patch: WidgetData = {};
    const added: { entry: number; item: T }[] = [];
    for (const item of items) {
        const add = numberedListPatch(list, cleared, { kind: 'add' });
        if (!add) {
            break;
        }
        assignStateRowPatch(cleared, add);
        Object.assign(patch, add);
        added.push({ entry: numberedListCountOf(list, cleared), item });
    }
    return { patch, cleared, added };
};

/**
 * The entry selected after an edit.
 *
 * @param list - The list.
 * @param edit - The edit.
 * @param patch - Its patch (its counter is the new count).
 * @returns Add: the new last entry; clone: the copy; remove: the following entry, after the last
 *   one the previous (`0` without entries); move: the moved entry at its new place.
 */
export const numberedListSelectionAfter = (list: NumberedList, edit: NumberedListEdit, patch: WidgetData): number => {
    const count = numberedListCountOf(list, patch);
    switch (edit.kind) {
        case 'add':
            return count;
        case 'clone':
            return edit.entry + 1;
        case 'remove':
            return Math.min(edit.entry, count);
        case 'move':
            return edit.to;
    }
};
