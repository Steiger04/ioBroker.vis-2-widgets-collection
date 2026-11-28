/**
 * The selected entry of a house type's list editor: which entry the list and the detail fields
 * show (ADR-0121 Nachtrag 2026-11-28, the Zustandseditor's selection pattern of ADR-0104).
 *
 * @module lib/heating/entrySelection
 * @remarks
 * List and detail are separate vis-2 custom fields (own React subtrees), so they share the
 * selection through module state of the widget bundle (`keyedStore`), keyed by the list's counter,
 * the view and the selected widgets. A selection change writes no project data, so it triggers no
 * vis-2 recalculation; it is remembered until the page reloads.
 */
import { useCallback } from 'react';

import { createKeyedStore } from '../../components/StateEditor/keyedStore';
import { clampStateRow, stateRowSelectionKey } from '../../components/StateEditor/stateRowSelection';

import type { RxWidgetInfoCustomComponentProperties } from '@iobroker/types-vis-2';

const selections = createKeyedStore<number>();

/**
 * The key a list's selection is remembered under.
 *
 * @param counter - The list's counter (a widget may hold more than one list).
 * @param props - The vis-2 editor context: the selected view and widgets.
 * @returns The selection key.
 */
export const entrySelectionKey = (counter: string, props: RxWidgetInfoCustomComponentProperties): string =>
    `${counter}\n${stateRowSelectionKey(props.selectedView, props.selectedWidgets ?? [])}`;

/**
 * The selected entry of a list and the function that changes it.
 *
 * @param key - See {@link entrySelectionKey}.
 * @param count - The number of entries.
 * @returns `[entry, select]` — `entry` is `0` without entries, else the stored one within the
 *   entries (an entry gone by a remove falls back to the last one, without writing anything).
 */
export const useEntrySelection = (key: string, count: number): [number, (entry: number) => void] => {
    const stored = selections.use(key) ?? 1;
    const select = useCallback((entry: number) => selections.set(key, entry), [key]);
    return [clampStateRow(stored, count), select];
};

/** Forgets every selection — for tests (the editor keeps them until the page reloads). */
export const resetEntrySelection = (): void => selections.clear();
