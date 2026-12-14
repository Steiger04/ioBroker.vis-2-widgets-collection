/**
 * What every field of a list editor reads: the entries, the shared selection, and whether the
 * selected widgets hold the same list (ADR-0121 Nachtrag 2026-11-28).
 *
 * @module widgets/families/shared/useEntryList
 * @remarks
 * The list and the detail fields are separate vis-2 custom fields; each calls this hook with its
 * Nummernliste and the props vis-2 hands it, so they agree on entries and selection without talking
 * to each other. The hook knows the list only; what an entry holds is the caller's.
 */
import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { entrySelectionKey, useEntrySelection } from './entrySelection';
import { numberedListCountOf, numberedListsDiffer } from './numberedList';

import type { NumberedList } from './numberedList';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** What a list editor field reads its list from. */
export interface EntryListSource {
    /** The list. */
    readonly list: NumberedList;
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    readonly data: WidgetData;
    /** The vis-2 editor context. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** The state every list editor field works from. */
export interface EntryListState {
    /** The stored data of every selected widget, in selection order. */
    readonly widgets: readonly WidgetData[];
    /** The first selected widget: it stands for all while their lists agree. */
    readonly first: WidgetData;
    /** The number of entries of the first selected widget. */
    readonly count: number;
    /** The selected entry — `0` without entries. */
    readonly selected: number;
    /** Selects an entry; writes no project data. */
    readonly select: (entry: number) => void;
    /** The selected widgets hold different lists: every edit is locked. */
    readonly differs: boolean;
}

/**
 * Reads the entries and the shared selection of one list editor.
 *
 * @param source - See {@link EntryListSource}.
 * @param source.list - The list.
 * @param source.data - The data vis-2 hands the field.
 * @param source.props - The vis-2 editor context.
 * @returns Entries, selection and the lock — of the first selected widget.
 */
export const useEntryList = ({ list, data, props }: EntryListSource): EntryListState => {
    // Under a multi-selection vis-2 hands merged `commonValues`; the stored widgets tell the truth.
    const widgets = readSelectedWidgetDatas(data, props);
    const first = widgets[0];
    const count = numberedListCountOf(list, first);
    const [selected, select] = useEntrySelection(entrySelectionKey(list.counter, props), count);
    const differs = numberedListsDiffer(list, widgets);
    return { widgets, first, count, selected, select, differs };
};
