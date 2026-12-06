/**
 * The list field of the date-and-time types in the attribute panel — the entries of the Zeitpunkte,
 * the places of the Weltzeit: the list with its edits, then the detail of the selected entry
 * (ADR-0121, the list editor of the Raumübersicht without multi-pick and without an entry dialog).
 *
 * @module lib/datetime/listFields
 * @remarks
 * A type hands in its {@link FamilyList}: the Nummernliste (counter, limit, keys of entry n), the
 * counter field's label and default, the two lines of a row and the fields of entry n. Two kinds of
 * fields come out:
 * 1. the counter, a data-bearing custom field (a number, counted within 0…max alike in widget and panel): the
 *    list with its edits (`lib/datetime/ListField`). The group must own a data key, so vis-2 renders its body;
 * 2. per data field of entry n a hull named `eintrag:<field>` — no data key, so under a
 *    multi-selection vis-2 keeps it — rendering that field of the selected entry through vis-2's
 *    `Editor` (`lib/widgetFamily/EntryDetailField`); hidden without entries.
 *
 * What a type shows between the list and the detail (notes on the entries) goes in as `below`.
 * The base fields a host needs to subscribe numbered ids stay with the type.
 */
import { guardWidgetData } from '../fieldFactories';
import EntryDetailField, { entryDetailGroups } from '../widgetFamily/EntryDetailField';
import { numberedListCountOf } from '../widgetFamily/numberedList';
import ListField from './ListField';

import type { EntryFieldsOf } from '../widgetFamily/EntryDetailField';
import type { NumberedList } from '../widgetFamily/numberedList';
import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The name prefix of the detail hulls: no data key starts with it. */
export const LIST_DETAIL_PREFIX = 'eintrag:';

/** The two lines of a row. */
export interface ListRowText {
    /** The upper line (the entry's effective name). */
    readonly top: string;
    /** The line below it. */
    readonly below: string;
    /** Where the line below gives way when it does not fit: `'start'` keeps its end (an id); the end by default. */
    readonly belowCut?: 'start' | 'end';
}

/**
 * The two lines of the row of entry n.
 *
 * @param entry - The entry number (1-based).
 * @param data - The stored data of the first selected widget: it stands for all while their lists agree.
 * @param widgets - The stored data of every selected widget (what a widget-wide setting reads, e.g. its zone).
 * @returns The texts, translated.
 */
export type ListRowTextOf = (entry: number, data: WidgetData, widgets: readonly WidgetData[]) => ListRowText;

/** What a type hands its list field. */
export interface FamilyList {
    /** The Nummernliste: counter, limit and the keys of entry n. */
    readonly list: NumberedList;
    /** The counter field: its label (a translation key, also the list's accessible name) and default. */
    readonly counter: { readonly label: string; readonly default: number };
    /** The two lines of a row. */
    readonly rowText: ListRowTextOf;
    /** The fields of entry n, see {@link EntryFieldsOf}; the same function for a list (a module constant). */
    readonly fieldsOf: EntryFieldsOf;
}

/**
 * Builds the list field of a date-and-time type.
 *
 * @param family - See {@link FamilyList}.
 * @param below - Fields that stand between the list and the detail; none by default.
 * @returns The counter with the list, `below`, then the detail hulls of the selected entry.
 */
export function familyListFields(
    family: FamilyList,
    below: readonly RxWidgetInfoAttributesField[] = [],
): RxWidgetInfoAttributesField[] {
    const { list, counter, fieldsOf } = family;
    const noEntries = (data: WidgetData): boolean => numberedListCountOf(list, data) === 0;
    return [
        {
            name: list.counter,
            type: 'custom',
            label: counter.label,
            noBinding: true,
            default: counter.default,
            // Any number: the widget counts it as the panel does (`numberedListCountOf`), cut to a whole one within
            // 0…max; anything else reads as unset, i.e. the default.
            storedValue: 'number',
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <ListField
                    family={family}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        } as ExtendedField,
        ...below,
        ...entryDetailGroups(fieldsOf).map(([lead], group) => ({
            name: `${LIST_DETAIL_PREFIX}${lead.name}`,
            type: 'custom' as const,
            label: (lead as { label?: string }).label ?? '',
            noBinding: true,
            hidden: noEntries,
            component: guardWidgetData((_field: unknown, data, _onDataChange, props) => (
                <EntryDetailField
                    list={list}
                    fieldsOf={fieldsOf}
                    group={group}
                    data={data}
                    props={props}
                />
            )),
        })),
    ];
}
