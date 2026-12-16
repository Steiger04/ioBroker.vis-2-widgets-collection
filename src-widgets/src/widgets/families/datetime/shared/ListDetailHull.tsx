/**
 * A detail hull of a date-and-time list: one field of the selected entry, in the host's row (ADR-0121 Nachtrag
 * 2026-11-28), through the detail hull of the shared layer (`widgets/families/shared/EntryDetailField`).
 *
 * @module widgets/families/datetime/shared/ListDetailHull
 * @remarks
 * The host knows no selected entry, so it cannot hide the row of a field that does not act for it, nor label it by
 * the entry. The hull does both from inside its value cell:
 * - a field whose `hidden` rule holds for every selected widget takes its row out of the panel (`SilentRow`);
 * - a field that declares {@link EntryLabelled.labelOf} shows that label in the row's label cell instead of its own.
 */
import { GlobalStyles } from '@mui/material';
import { useRef, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

import { useLabelCell } from '@/core/fields/StateEditor/useLabelCell';
import { translate } from '@/core/util/translate';
import EntryDetailField, { type EntryFieldsOf } from '@/widgets/families/shared/EntryDetailField';
import { useEntryList, type EntryListSource } from '@/widgets/families/shared/useEntryList';
import { SilentRow } from '@/widgets/families/shared/panelDisplay';

import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** A field of an entry whose label follows the stored data of the selected widgets. */
export interface EntryLabelled {
    /**
     * @param widgets - The stored data of every selected widget.
     * @returns The label's translation key.
     */
    readonly labelOf?: (widgets: readonly WidgetData[]) => string;
}

/** The label cell that holds a label of its own shows nothing of the host's. */
const OWN_LABEL = { 'td:has(> [data-datetime-label]) > :not([data-datetime-label])': { display: 'none' } };

/**
 * A label in the label cell of the row the hull stands in.
 *
 * @param props - The label.
 * @param props.text - The translated label.
 * @returns The anchor in the value cell, the label in the label cell.
 */
function RowLabel({ text }: { text: string }): ReactElement {
    const anchor = useRef<HTMLSpanElement>(null);
    const cell = useLabelCell(anchor);
    return (
        <>
            <span ref={anchor} />
            {cell && (
                <>
                    <GlobalStyles styles={OWN_LABEL} />
                    {createPortal(<span data-datetime-label="">{text}</span>, cell)}
                </>
            )}
        </>
    );
}

/** Whether a field's `hidden` rule holds for every selected widget (vis-2 `checkFunction`). */
const hiddenForAll = (field: RxWidgetInfoAttributesField, widgets: readonly WidgetData[]): boolean => {
    const { hidden } = field as { hidden?: unknown };
    return typeof hidden === 'function' && widgets.every(data => !!(hidden as (data: WidgetData) => unknown)(data));
};

/** Props of {@link ListDetailHull}: the list source and the hull's field of entry n. */
export interface ListDetailHullProps extends EntryListSource {
    /** The hull's field of entry n (one field). */
    readonly fieldsOf: EntryFieldsOf;
}

/**
 * Renders a detail hull of a date-and-time list.
 *
 * @param hullProps - See {@link ListDetailHullProps}.
 * @param hullProps.list - The list.
 * @param hullProps.fieldsOf - The hull's field of entry n.
 * @param hullProps.data - The data vis-2 hands the field.
 * @param hullProps.props - The vis-2 editor context.
 * @returns The field of the selected entry, with its label where it has its own; a silent row where it acts in none
 *   of the selected widgets.
 */
function ListDetailHull({ list, fieldsOf, data, props }: ListDetailHullProps): ReactElement {
    const { widgets, selected } = useEntryList({ list, data, props });
    const field = selected > 0 ? fieldsOf(selected)[0] : undefined;
    if (field && hiddenForAll(field, widgets)) {
        return <SilentRow />;
    }
    const label = (field as EntryLabelled | undefined)?.labelOf?.(widgets);
    return (
        <>
            <EntryDetailField
                list={list}
                fieldsOf={fieldsOf}
                group={0}
                data={data}
                props={props}
            />
            {label && <RowLabel text={translate(label)} />}
        </>
    );
}

export default ListDetailHull;
