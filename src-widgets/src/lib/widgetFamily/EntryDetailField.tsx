/**
 * A detail field of a list editor: one field of the selected entry, as a native vis-2 attribute row
 * (ADR-0121 Nachtrag 2026-11-28, checkpoint 1).
 *
 * @module lib/widgetFamily/EntryDetailField
 * @remarks
 * The detail is what the caller declares as the fields of entry n (`fieldsOf(n)`, numbered names).
 * Each of its data fields gets a custom-field hull in the panel with the field's native label row;
 * the hull renders the field of the selected entry n through vis-2's `Editor`. vis-2 then writes it
 * into every selected widget and runs the field's own `onChange`.
 *
 * The custom fields that stand right after a data field render in the same hull, below it, through
 * the same `Editor`: their `hidden` rule reads entry n, which vis-2 cannot evaluate for a hull (it
 * knows no selected entry, and a selection change triggers no recalculation). The hull evaluates the
 * rule on every selected widget's stored data, hidden only when it holds for all (vis-2
 * `checkFunction`); so it does for the data field itself.
 *
 * A selection change only re-renders the hulls (`lib/widgetFamily/entrySelection`); the `Editor`
 * call is keyed by the numbered name, so a new entry starts every field fresh. While the selected
 * widgets hold different lists, the hull locks its field and leaves the companions out.
 */
import { Box } from '@mui/material';
import type React from 'react';

import { vis2EditorOf } from '../../components/StateEditor/StateDetailField';
import { EditorSlot } from './panelParts';
import { useEntryList } from './useEntryList';

import type { NumberedList } from './numberedList';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

/**
 * The fields of entry n of a list, in panel order; called without a number for the unnumbered
 * names the hulls are declared by. The same structure for every entry; pure per entry, so the
 * groups are remembered per function — keep it the same function for a list.
 */
export type EntryFieldsOf = (entry?: number) => readonly RxWidgetInfoAttributesField[];

/** One hull's fields: a data field, then the custom fields that stand below it. */
export type EntryDetailGroup = readonly [RxWidgetInfoAttributesField, ...RxWidgetInfoAttributesField[]];

/** The groups per field set and entry number. */
const groupCache = new WeakMap<EntryFieldsOf, Map<number | undefined, readonly EntryDetailGroup[]>>();

/**
 * The fields of one entry, grouped per hull: each data field starts a group, a custom field joins
 * the group before it.
 *
 * @param fieldsOf - The fields of entry n, see {@link EntryFieldsOf}.
 * @param entry - The entry number; none for the unnumbered names the hulls are declared by.
 * @returns The groups, in panel order — the same structure for every entry.
 */
export const entryDetailGroups = (fieldsOf: EntryFieldsOf, entry?: number): readonly EntryDetailGroup[] => {
    let byFields = groupCache.get(fieldsOf);
    if (!byFields) {
        byFields = new Map();
        groupCache.set(fieldsOf, byFields);
    }
    let groups = byFields.get(entry);
    if (!groups) {
        const built: RxWidgetInfoAttributesField[][] = [];
        for (const field of fieldsOf(entry)) {
            if ((field as { type?: string }).type === 'custom' && built.length > 0) {
                built[built.length - 1].push(field);
            } else {
                built.push([field]);
            }
        }
        groups = built as unknown as readonly EntryDetailGroup[];
        byFields.set(entry, groups);
    }
    return groups;
};

/** Whether a field's `hidden` rule holds for every selected widget (vis-2 `checkFunction`). */
const hiddenForAll = (field: RxWidgetInfoAttributesField, widgets: readonly WidgetData[]): boolean => {
    const { hidden } = field as { hidden?: unknown };
    return typeof hidden === 'function' && widgets.every(data => !!(hidden as (data: WidgetData) => unknown)(data));
};

/** Props of {@link EntryDetailField}: the custom-field props plus the list, its fields and the hull's group. */
export interface EntryDetailFieldProps {
    /** The list whose selected entry the hull shows. */
    readonly list: NumberedList;
    /** The fields of entry n. */
    readonly fieldsOf: EntryFieldsOf;
    /** The hull's place among {@link entryDetailGroups}. */
    readonly group: number;
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    readonly data: WidgetData;
    /** Writes one patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/**
 * Renders one hull of the selected entry's detail.
 *
 * @param fieldProps - See {@link EntryDetailFieldProps}.
 * @param fieldProps.list - The list.
 * @param fieldProps.fieldsOf - The fields of entry n.
 * @param fieldProps.group - The hull's place among the groups.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The field of the selected entry and its visible companions; nothing without an entry.
 */
function EntryDetailField({ list, fieldsOf, group, data, props }: EntryDetailFieldProps): React.JSX.Element | null {
    const { widgets, selected, differs } = useEntryList({ list, data, props });
    const Editor = vis2EditorOf(props);
    if (!Editor || selected < 1) {
        return null;
    }
    const [lead, ...companions] = entryDetailGroups(fieldsOf, selected)[group];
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
