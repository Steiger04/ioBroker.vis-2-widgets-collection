/**
 * The list field of the date-and-time types in the attribute panel — the entries of the Zeitpunkte,
 * the places of the Weltzeit: the list with its edits, then the detail of the selected entry
 * (ADR-0121, the list editor of the Raumübersicht without multi-pick and without an entry dialog).
 *
 * @module widgets/families/datetime/shared/listFields
 * @remarks
 * A type hands in its {@link FamilyList}: the Nummernliste (counter, limit, keys of entry n), the
 * counter field's label and default, the two lines of a row and the fields of entry n. Two kinds of
 * fields come out:
 * 1. the counter, a data-bearing custom field (a number, counted within 0…max alike in widget and panel): the
 *    list with its edits (`widgets/families/datetime/shared/ListField`). The group must own a data key, so vis-2 renders its body;
 * 2. per data field of entry n a hull named `eintrag:<field>` — no data key, so under a
 *    multi-selection vis-2 keeps it — rendering that field of the selected entry through vis-2's
 *    `Editor` (`widgets/families/datetime/shared/ListDetailHull` around `widgets/families/shared/EntryDetailField`); hidden without entries,
 *    its row out of the panel while its field acts in none of the selected widgets. A custom field that
 *    stores a value (it declares `storedValue`, as the zone of an Ort) is a data field with a hull
 *    of its own; a custom field that stores nothing (a note) stands in the hull before it.
 *
 * The panel counts the entries as the widget reads its counter (the Lese-Naht, ADR-0114): a counter
 * the data leave unset, or one that is no number, is its default — a Weltzeit the
 * assistant inserted without `ortAnzahl` shows one Ort, and so does its list.
 *
 * What a type shows between the list and the detail (notes on the entries) goes in as `below`.
 * The base fields a host needs to subscribe numbered ids stay with the type.
 */
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { isUnset } from '@/core/util/fieldDefaults';
import { isUsableValue } from '@/core/util/usableWidgetData';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import ListDetailHull from './ListDetailHull';
import ListField from './ListField';

import type { EntryFieldsOf } from '@/widgets/families/shared/EntryDetailField';
import type { NumberedList } from '@/widgets/families/shared/numberedList';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

/** The name prefix of the detail hulls: no data key starts with it. */
export const LIST_DETAIL_PREFIX = 'eintrag:';

/** Whether a field of an entry stands in the hull before it: a custom field that stores nothing. */
const joinsHullBefore = (field: RxWidgetInfoAttributesField): boolean =>
    (field as { type?: string }).type === 'custom' && !('storedValue' in field);

/** The fields of entry n split into hulls: each data field starts one, a field that stores nothing joins it. */
const hullsOfEntry = (fields: readonly RxWidgetInfoAttributesField[]): RxWidgetInfoAttributesField[][] =>
    fields.reduce<RxWidgetInfoAttributesField[][]>((hulls, field) => {
        if (joinsHullBefore(field) && hulls.length > 0) {
            hulls[hulls.length - 1].push(field);
        } else {
            hulls.push([field]);
        }
        return hulls;
    }, []);

/** The fields of each hull, per list: one function each, the same for a list (the detail remembers by it). */
const hullFields = new WeakMap<EntryFieldsOf, readonly EntryFieldsOf[]>();

/**
 * The fields of entry n per hull, as functions of n.
 *
 * @param fieldsOf - The fields of entry n.
 * @returns One function per hull, the same functions for the same `fieldsOf`.
 */
function hullFieldsOf(fieldsOf: EntryFieldsOf): readonly EntryFieldsOf[] {
    let hulls = hullFields.get(fieldsOf);
    if (!hulls) {
        hulls = hullsOfEntry(fieldsOf()).map(
            (_hull, index) => (entry?: number) => hullsOfEntry(fieldsOf(entry))[index],
        );
        hullFields.set(fieldsOf, hulls);
    }
    return hulls;
}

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

/** The project map of the custom-field context, as far as the list reads it (`core/fields/selectedWidgets`). */
type StoredViews = Record<string, { widgets?: Record<string, { data?: WidgetData } | undefined> } | undefined>;

/** What a list field reads: the data vis-2 hands it and the editor context with the stored widgets. */
interface ListSource {
    readonly data: WidgetData;
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/**
 * The data with its counter as the widget reads it: kept where it is a number (`numberedListCountOf` cuts it),
 * else — emptied, too — the counter's default.
 *
 * @param data - The stored data of a widget.
 * @param name - The counter's key.
 * @param fallback - The counter's default.
 * @returns The data itself, or a copy with the default.
 */
const countedAsWidget = (data: WidgetData, name: string, fallback: number): WidgetData =>
    !isUnset(data[name]) && data[name] !== '' && isUsableValue('number', data[name])
        ? data
        : { ...data, [name]: fallback };

/**
 * What a list field reads, its counter as the widget reads it in each selected widget.
 *
 * @param source - The data vis-2 hands the field and its editor context.
 * @param name - The counter's key.
 * @param fallback - The counter's default.
 * @returns The same source where every counter is usable, else one with the defaults.
 */
function listSourceAsWidget(source: ListSource, name: string, fallback: number): ListSource {
    const { data, props } = source;
    const read = (one: WidgetData): WidgetData => countedAsWidget(one, name, fallback);
    const views = props.context?.views as unknown as StoredViews | undefined;
    const view = views?.[props.selectedView];
    const widgets = view?.widgets;
    const ids = (props.selectedWidgets?.length ? props.selectedWidgets : [props.selectedWidget]) as unknown[];
    const readWidgets = Object.fromEntries(
        ids.flatMap(id => {
            const one = typeof id === 'string' ? widgets?.[id] : undefined;
            return one?.data && read(one.data) !== one.data ? [[id as string, { ...one, data: read(one.data) }]] : [];
        }),
    );
    if (read(data) === data && Object.keys(readWidgets).length === 0) {
        return source;
    }
    return {
        data: read(data),
        props: {
            ...props,
            context: {
                ...props.context,
                views: { ...views, [props.selectedView]: { ...view, widgets: { ...widgets, ...readWidgets } } },
            },
        } as unknown as RxWidgetInfoCustomComponentProperties,
    };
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
    const asWidget = (data: WidgetData, props: RxWidgetInfoCustomComponentProperties): ListSource =>
        listSourceAsWidget({ data, props }, list.counter, counter.default);
    const noEntries = (data: WidgetData): boolean =>
        numberedListCountOf(list, countedAsWidget(data, list.counter, counter.default)) === 0;
    return [
        {
            name: list.counter,
            type: 'custom',
            label: counter.label,
            noBinding: true,
            default: counter.default,
            // Any number: the widget counts it as the panel does (`numberedListCountOf`), cut to a whole one within
            // 0…max; anything else reads as unset, i.e. the default — an emptied counter, too.
            storedValue: 'number',
            emptiedReadsUnset: true,
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <ListField
                    family={family}
                    {...asWidget(data, props)}
                    onDataChange={onDataChange}
                />
            )),
        } as ExtendedField,
        ...below,
        ...hullFieldsOf(fieldsOf).map(hull => ({
            name: `${LIST_DETAIL_PREFIX}${hull()[0].name}`,
            type: 'custom' as const,
            label: (hull()[0] as { label?: string }).label ?? '',
            noBinding: true,
            hidden: noEntries,
            component: guardWidgetData((_field: unknown, data, _onDataChange, props) => (
                <ListDetailHull
                    list={list}
                    // The hull's own fields alone: the detail groups them as one.
                    fieldsOf={hull}
                    {...asWidget(data, props)}
                />
            )),
        })),
    ];
}
