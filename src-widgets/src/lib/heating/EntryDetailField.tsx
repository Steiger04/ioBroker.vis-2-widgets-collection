/**
 * A detail field of a house type's list editor: one field of the binding building block for the
 * selected entry, as a native vis-2 attribute row (ADR-0121 Nachtrag 2026-11-28, checkpoint 1).
 *
 * @module lib/heating/EntryDetailField
 * @remarks
 * The detail is the binding building block (`heatingBindingFields(subset, n)`) of the selected
 * entry n. Each of its data fields — an id field of a Bedeutung, Bezeichnung, Unterzeile — gets a
 * custom-field hull in the panel with the field's native label row; the hull renders the field of
 * entry n through vis-2's `Editor`. vis-2 then writes it into every selected widget and runs the
 * field's own `onChange`: the pick of the main Bedeutung prefills entry n as in the Raumthermostat
 * (`mainPickPrefill(subset, n)`), every other pick stores its object and mapping.
 *
 * The custom fields the building block places right after a data field — the Wertezuordnung below
 * its Bedeutung, the prefill InfoBox below the main Bedeutung — render in the same hull, below it,
 * through the same `Editor`: their `hidden` rule reads entry n, which vis-2 cannot evaluate for a
 * hull (it knows no selected entry, and a selection change triggers no recalculation). The hull
 * evaluates the rule on every selected widget's stored data, hidden only when it holds for all
 * (vis-2 `checkFunction`).
 *
 * A selection change only re-renders the hulls (`lib/widgetFamily/entrySelection`); the `Editor` call is
 * keyed by the numbered name, so a new entry starts every field fresh. While the selected widgets
 * hold different lists, the hull locks its field and leaves the companions out.
 */
import { Box } from '@mui/material';
import type React from 'react';

import { vis2EditorOf } from '../../components/StateEditor/StateDetailField';
import { heatingBindingFields } from './bindingFields';
import { EditorSlot } from './panelParts';
import { useEntryList } from '../widgetFamily/useEntryList';

import type { MeaningSubset } from './meaningCatalog';
import type { EntryListFieldProps } from './entryListShape';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** One hull's fields: a data field, then the custom fields that stand below it. */
export type EntryDetailGroup = readonly [RxWidgetInfoAttributesField, ...RxWidgetInfoAttributesField[]];

/** The groups per subset and entry number: the building block's fields are pure per entry. */
const groupCache = new WeakMap<MeaningSubset, Map<number | undefined, readonly EntryDetailGroup[]>>();

/**
 * The fields of the binding building block for one entry, grouped per hull: each data field starts
 * a group, a custom field joins the group before it.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @param entry - The entry number; none for the unnumbered names the hulls are declared by.
 * @returns The groups, in the building block's order — the same structure for every entry.
 */
export const entryDetailGroups = (subset: MeaningSubset, entry?: number): readonly EntryDetailGroup[] => {
    let bySubset = groupCache.get(subset);
    if (!bySubset) {
        bySubset = new Map();
        groupCache.set(subset, bySubset);
    }
    let groups = bySubset.get(entry);
    if (!groups) {
        const built: RxWidgetInfoAttributesField[][] = [];
        for (const field of heatingBindingFields(subset, entry)) {
            if ((field as { type?: string }).type === 'custom' && built.length > 0) {
                built[built.length - 1].push(field);
            } else {
                built.push([field]);
            }
        }
        groups = built as unknown as readonly EntryDetailGroup[];
        bySubset.set(entry, groups);
    }
    return groups;
};

/** Whether a field's `hidden` rule holds for every selected widget (vis-2 `checkFunction`). */
const hiddenForAll = (field: RxWidgetInfoAttributesField, widgets: readonly WidgetData[]): boolean => {
    const { hidden } = field as { hidden?: unknown };
    return typeof hidden === 'function' && widgets.every(data => !!(hidden as (data: WidgetData) => unknown)(data));
};

/** Props of {@link EntryDetailField}: the custom-field props plus the hull's group. */
export type EntryDetailFieldProps = EntryListFieldProps & {
    /** The hull's place among {@link entryDetailGroups}. */
    readonly group: number;
};

/**
 * Renders one hull of the selected entry's detail.
 *
 * @param fieldProps - See {@link EntryDetailFieldProps}.
 * @param fieldProps.group - The hull's place among the groups.
 * @returns The field of the selected entry and its visible companions; nothing without an entry.
 */
function EntryDetailField({ group, ...fieldProps }: EntryDetailFieldProps): React.JSX.Element | null {
    const { widgets, selected, differs } = useEntryList({
        list: fieldProps.spec.list,
        data: fieldProps.data,
        props: fieldProps.props,
    });
    const Editor = vis2EditorOf(fieldProps.props);
    if (!Editor || selected < 1) {
        return null;
    }
    const [lead, ...companions] = entryDetailGroups(fieldProps.spec.subset, selected)[group];
    if (hiddenForAll(lead, widgets)) {
        return null;
    }
    const shown = differs ? [] : companions.filter(field => !hiddenForAll(field, widgets));

    return (
        <Box
            data-entry-detail={lead.name}
            sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, width: '100%', minWidth: 0 }}
        >
            <EditorSlot
                key={lead.name}
                Editor={Editor}
                field={lead}
                disabled={differs}
            />
            {shown.map(field => (
                <EditorSlot
                    key={field.name}
                    Editor={Editor}
                    field={field}
                />
            ))}
        </Box>
    );
}

export default EntryDetailField;
