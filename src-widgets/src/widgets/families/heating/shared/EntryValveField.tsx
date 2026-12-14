/**
 * The valves in the detail of a house type's list entry: the valve list, filtered to the selected
 * entry's zone (ADR-0121 with its Nachtrag 2026-11-28).
 *
 * @module widgets/families/heating/shared/EntryValveField
 * @remarks
 * The field is the valve counter `ventilAnzahl` itself, so vis-2 evaluates its `hidden` rule on
 * stored data alone (it knows no selected entry). It reads the selection like every field of the
 * list editor (`widgets/families/shared/useEntryList`) and hands the entry number to the valve list
 * (`widgets/families/heating/shared/ValveList`) as its filter „Zone n“: the valves of zone n by the Kreiszuordnung, an
 * added valve gets zone n — each with its Ventilzustand where the type declares it.
 * While the selected widgets hold different entry lists — their zone references included — every
 * edit is locked, as in the rest of the detail.
 */
import type React from 'react';

import { useEntryList } from '@/widgets/families/shared/useEntryList';
import ValveList from './ValveList';

import type { EntryListFieldProps } from './entryListShape';

/**
 * Renders the valves of the selected entry.
 *
 * @param fieldProps - See {@link EntryListFieldProps}.
 * @returns The filtered valve list; nothing without an entry.
 */
function EntryValveField(fieldProps: EntryListFieldProps): React.JSX.Element | null {
    const { selected, differs } = useEntryList({
        list: fieldProps.spec.list,
        data: fieldProps.data,
        props: fieldProps.props,
    });
    if (selected < 1) {
        return null;
    }
    return (
        <ValveList
            data={fieldProps.data}
            onDataChange={fieldProps.onDataChange}
            props={fieldProps.props}
            filter={{ zone: selected }}
            locked={differs}
            valveState={fieldProps.spec.valveState}
        />
    );
}

export default EntryValveField;
