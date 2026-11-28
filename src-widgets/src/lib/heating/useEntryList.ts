/**
 * What every field of a house type's list editor reads: the entries, the shared selection, and
 * whether the selected widgets hold the same list (ADR-0121 Nachtrag 2026-11-28).
 *
 * @module lib/heating/useEntryList
 * @remarks
 * The list and the detail fields are separate vis-2 custom fields; each calls this hook with the
 * props vis-2 hands it, so they agree on entries and selection without talking to each other. The
 * editor knows the subset of its entries as a parameter, never the type (stage 3 lists devices).
 */
import { readSelectedWidgetDatas } from '../../components/selectedWidgets';
import { entrySelectionKey, useEntrySelection } from './entrySelection';
import { numberedListCountOf } from './numberedList';

import type { MeaningSubset } from './meaningCatalog';
import type { NumberedList } from './numberedList';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** The parameters of one list editor. */
export interface EntryListSpec {
    /** The Bedeutungen each entry offers: the detail shows their binding. */
    readonly subset: MeaningSubset;
    /** The stored list: counter, limit, the keys of an entry and the references that follow it. */
    readonly list: NumberedList;
    /** The translation key (one `%s`, the entry number) of an entry without Bezeichnung. */
    readonly unnamedLabel: string;
    /** The entries own the valves (`ventil{m}Zone`): the list shows the valves without a zone. */
    readonly valves: boolean;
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

/** A list as a comparable text: every key of every entry and every reference. */
const listSignature = (list: NumberedList, data: WidgetData): string => {
    const count = numberedListCountOf(list, data);
    const keys = Array.from({ length: count }, (_, i) => list.keysOf(i + 1)).flat();
    const { references } = list;
    if (references) {
        const referring = numberedListCountOf({ ...list, counter: references.counter }, data);
        keys.push(references.counter, ...Array.from({ length: referring }, (_, i) => references.keyOf(i + 1)));
    }
    return JSON.stringify([count, keys.map(key => data[key] ?? null)]);
};

/**
 * Reads the entries and the shared selection of one list editor.
 *
 * @param fieldProps - The props of the field.
 * @param fieldProps.spec - The editor's parameters.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns Entries, selection and the lock — of the first selected widget.
 */
export const useEntryList = ({ spec, data, props }: Omit<EntryListFieldProps, 'onDataChange'>): EntryListState => {
    // Under a multi-selection vis-2 hands merged `commonValues`; the stored widgets tell the truth.
    const widgets = readSelectedWidgetDatas(data, props);
    const first = widgets[0];
    const count = numberedListCountOf(spec.list, first);
    const [selected, select] = useEntrySelection(entrySelectionKey(spec.list.counter, props), count);
    const differs = widgets.length > 1 && new Set(widgets.map(one => listSignature(spec.list, one))).size > 1;
    return { widgets, first, count, selected, select, differs };
};
