/**
 * The valve list of the heating binding block: a small counted list of valve values (ADR-0119,
 * ADR-0121).
 *
 * @module lib/heating/valveListFields
 * @remarks
 * Stored as `ventil1…ventilN`, each with its `ventil{m}Object`, and the counter `ventilAnzahl` —
 * the flat shape the house types share; the zone reference `ventil{m}Zone` exists only there.
 * Each valve may carry its Ventilzustand `ventilZustand{m}` with its object and Wertezuordnung
 * (ADR-0119 Nachtrag 2026-11-29), optional. Three fields:
 * 1. the base fields `ventil` and `ventilZustand`, declared once, hidden, as id fields: the host
 *    takes `ventil1…99` and `ventilZustand1…99` for ids by its digit rule (name minus up to two
 *    trailing digits is a declared id field) and subscribes them — which is why the state is
 *    `ventilZustand{m}`, not `ventil{m}Zustand`; they carry the mirrors of `createIdField` for the
 *    Lese-Naht. Only the assistant sees them (`describe_widget_type` lists hidden fields): their
 *    labels tell it to leave them empty and to store the valves as `ventil1…N` with `ventilAnzahl`;
 * 2. the custom field `ventilAnzahl`: per valve the host's native id field (through vis-2's
 *    `Editor`, the pick chain of `createIdField` under the numbered name) with a remove button,
 *    its Ventilzustand field and, while that is bound, its Wertezuordnung, then an add button. Add
 *    and remove are edits of the valves' Nummernliste (`VALVE_NUMBERED_LIST`): a remove moves the
 *    later valves up together with their objects and states and deletes the last one in one
 *    patch.
 *
 * Not vis-2's indexed group: its delete, move and clone carry only the group's declared fields
 * (`Attributes/Widget/index.tsx` onGroupMove), and `ventil{m}Object` cannot be declared under
 * that name in a group, so a removed valve would leave its object with the next valve.
 */
import { createIdField } from '../commonObjectFields';
import { guardWidgetData } from '../fieldFactories';
import { VALVE_LIST, VALVE_STATE } from './meaningCatalog';
import ValveList from './ValveList';
import { VALVE_PICK_OPTIONS } from './valveListShape';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import type React from 'react';

/**
 * The hidden base declarations `ventil` and `ventilZustand`: the host subscribes `ventil1…99` and
 * `ventilZustand1…99` by them. Every valve list of the family declares them beside its counter.
 *
 * @returns The two hidden id fields.
 */
export function heatingValveBaseFields(): RxWidgetInfoAttributesField[] {
    return [
        {
            ...createIdField(VALVE_LIST.field, VALVE_LIST.valueTypes, VALVE_PICK_OPTIONS),
            // Only the assistant reads it: it must not take the base field for valve 1.
            label: VALVE_LIST.baseLabel,
            hidden: () => true,
        },
        {
            ...createIdField(VALVE_STATE.field, VALVE_STATE.valueTypes, VALVE_PICK_OPTIONS),
            label: VALVE_STATE.baseLabel,
            hidden: () => true,
        },
    ];
}

/**
 * The custom field of the valve counter `ventilAnzahl`, as every valve list of the family declares
 * it (the Raumthermostat's valves, the Raumübersicht's valves of an entry, the Fußbodenheizung's
 * circuits).
 *
 * @param label - The field's label.
 * @param render - Renders the list from what vis-2 hands the custom field.
 * @param hidden - When vis-2 hides the field; shown always where left out.
 * @returns The field.
 */
export function valveCounterField(
    label: string,
    render: (
        data: WidgetData,
        onDataChange: (patch: WidgetData) => void,
        props: RxWidgetInfoCustomComponentProperties,
    ) => React.JSX.Element,
    hidden?: (data: WidgetData) => boolean,
): ExtendedField {
    return {
        name: VALVE_LIST.counter,
        type: 'custom',
        label,
        noBinding: true,
        ...(hidden ? { hidden } : {}),
        // The counter: a whole number within the host's digit rule; anything else reads as unset,
        // i.e. no valve (lib/usableWidgetData).
        default: 0,
        storedValue: { whole: { min: 0, max: VALVE_LIST.max } },
        component: guardWidgetData((_field: unknown, data, onDataChange, props) => render(data, onDataChange, props)),
    };
}

/**
 * Builds the valve list fields.
 *
 * @returns The hidden base declarations and the list field `ventilAnzahl`.
 */
export function heatingValveListFields(): RxWidgetInfoAttributesField[] {
    return [
        ...heatingValveBaseFields(),
        valveCounterField(VALVE_LIST.listLabel, (data, onDataChange, props) => (
            <ValveList
                data={data}
                onDataChange={onDataChange}
                props={props}
            />
        )),
    ];
}
