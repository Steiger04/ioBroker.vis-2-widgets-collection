/**
 * The list operation of a Nummernliste in the attribute panel: lock, the patch per edit, the focus
 * target after an edit and the multi-pick guard — one place for the entry list, the circuit list
 * and the valve list with its filters (ADR-0121 Nachtrag 2026-11-29, K1).
 *
 * @module lib/heating/useNumberedListOperation
 * @remarks
 * Each list draws its own rows (a detail selection, a zone choice, a label, a remove only) and
 * reaches the edits through this hook and the shared button (`EditButton` in
 * `lib/heating/panelParts`):
 * - **Lock:** one patch goes into every selected widget, so every edit is locked while their lists
 *   differ (`numberedListsDiffer`) or the caller locks (the entry lists differ).
 * - **Patch:** every edit is one patch of the numbered list, computed from the first selected
 *   widget; an added entry may get keys of its own in the same patch (a valve added in an entry's
 *   detail belongs to that entry).
 * - **Focus:** after a remove the focus goes to the following shown row, else the previous one,
 *   else to the list; after every other edit to the list. A row offers its focus target by the
 *   button's `rowFocus`. A button the edit removes or disables would drop the focus to `<body>`,
 *   where vis-2 deletes the selected widget on Delete.
 * - **Multi-pick guard:** while a multi-pick is computed, no edit, no other write of the list's
 *   rows and no second pick runs — its patch is computed from the data it started with.
 */
import { useLayoutEffect, useRef } from 'react';

import { numberedListCountOf, numberedListPatch, numberedListsDiffer } from './numberedList';

import type { NumberedList, NumberedListEdit } from './numberedList';
import type { WidgetData } from '@iobroker/types-vis-2';
import type React from 'react';

/** The attribute a row's focus target carries (`EditButton` with `rowFocus`). */
export const ROW_FOCUS_ATTRIBUTE = 'data-row-focus';

/** What a list hands its operation. */
export interface NumberedListOperationOptions {
    /** The list's declaration. */
    readonly list: NumberedList;
    /** The stored data of every selected widget, in selection order; the first stands for all. */
    readonly widgets: readonly WidgetData[];
    /** Writes one patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    /** The list element: it holds the rows' focus targets and takes the focus by default. */
    readonly listRef: React.RefObject<HTMLElement | null>;
    /** Locks every edit from outside (the entry lists differ). */
    readonly locked?: boolean;
    /** The entries the list shows, in row order; every entry where left out. */
    readonly shown?: readonly number[];
    /** The keys an added entry gets in the same patch, by its number. */
    readonly addedEntry?: (entry: number) => WidgetData;
    /** Takes the focus where it goes to the list; the list element where left out. */
    readonly focusList?: () => void;
    /** Called after an edit was written, with its patch (the entry list's selection follows). */
    readonly onEdited?: (edit: NumberedListEdit, patch: WidgetData) => void;
}

/** What a list draws its edits from. */
export interface NumberedListOperation {
    /** The first selected widget: it stands for all while their lists agree. */
    readonly first: WidgetData;
    /** The number of entries of the first selected widget. */
    readonly count: number;
    /** The selected widgets hold different lists. */
    readonly differs: boolean;
    /** The patch of an edit; `null` while locked or when the edit is refused. */
    readonly patchOf: (edit: NumberedListEdit) => WidgetData | null;
    /** Writes the patch of an edit and moves the focus; nothing while locked, refused or picking. */
    readonly run: (edit: NumberedListEdit) => void;
    /** Writes a patch computed elsewhere (a multi-pick) and hands the focus to the list. */
    readonly write: (patch: WidgetData) => void;
    /**
     * Writes a patch beside the numbered edits (a circuit's zone): nothing while a multi-pick runs,
     * whose patch would not know it; the focus stays where it is.
     */
    readonly update: (patch: WidgetData) => void;
    /** Runs a multi-pick; ignored while one runs, and no edit runs meanwhile. */
    readonly pick: (task: () => Promise<void>) => Promise<void>;
}

/** Where the focus goes after the next render: a row's place among the shown rows, or the list. */
type FocusTarget = { readonly row: number } | 'list';

/**
 * The list operation of one list editor.
 *
 * @param options - See {@link NumberedListOperationOptions}.
 * @param options.list - The list's declaration.
 * @param options.widgets - The stored data of every selected widget.
 * @param options.onDataChange - Writes one patch into every selected widget.
 * @param options.listRef - The list element.
 * @param options.locked - Locks every edit from outside.
 * @param options.shown - The entries the list shows, in row order.
 * @param options.addedEntry - The keys an added entry gets in the same patch.
 * @param options.focusList - Takes the focus where it goes to the list.
 * @param options.onEdited - Called after an edit was written.
 * @returns See {@link NumberedListOperation}.
 */
export function useNumberedListOperation({
    list,
    widgets,
    onDataChange,
    listRef,
    locked: lockedOutside = false,
    shown,
    addedEntry,
    focusList,
    onEdited,
}: NumberedListOperationOptions): NumberedListOperation {
    const first = widgets[0];
    const count = numberedListCountOf(list, first);
    const differs = numberedListsDiffer(list, widgets);
    const locked = lockedOutside || differs;
    const picking = useRef(false);
    const pendingFocus = useRef<FocusTarget | undefined>(undefined);
    useLayoutEffect(() => {
        const target = pendingFocus.current;
        if (target === undefined) {
            return;
        }
        pendingFocus.current = undefined;
        const rows = [...(listRef.current?.querySelectorAll<HTMLElement>(`[${ROW_FOCUS_ATTRIBUTE}]`) ?? [])];
        const row = target === 'list' ? undefined : rows[Math.min(target.row, rows.length - 1)];
        if (row) {
            row.focus();
        } else if (focusList) {
            focusList();
        } else {
            listRef.current?.focus();
        }
    });

    const patchOf = (edit: NumberedListEdit): WidgetData | null => {
        if (locked) {
            return null;
        }
        const patch = numberedListPatch(list, first, edit);
        if (patch && edit.kind === 'add' && addedEntry) {
            Object.assign(patch, addedEntry(numberedListCountOf(list, patch)));
        }
        return patch;
    };
    const write = (patch: WidgetData, focus: FocusTarget = 'list'): void => {
        pendingFocus.current = focus;
        onDataChange(patch);
    };
    const run = (edit: NumberedListEdit): void => {
        const patch = picking.current ? null : patchOf(edit);
        if (!patch) {
            return;
        }
        const rows = shown ?? Array.from({ length: count }, (_, i) => i + 1);
        write(patch, edit.kind === 'remove' ? { row: Math.max(0, rows.indexOf(edit.entry)) } : 'list');
        onEdited?.(edit, patch);
    };
    const update = (patch: WidgetData): void => {
        if (!picking.current) {
            onDataChange(patch);
        }
    };
    const pick = async (task: () => Promise<void>): Promise<void> => {
        if (picking.current) {
            return;
        }
        picking.current = true;
        try {
            await task();
        } finally {
            picking.current = false;
        }
    };
    return { first, count, differs, patchOf, run, write: patch => write(patch), update, pick };
}
