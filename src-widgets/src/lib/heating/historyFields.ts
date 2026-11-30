/**
 * The field module of the Verlauf: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/historyFields
 * @remarks
 * - The binding is the binding building block (`lib/heating/bindingFields`) of the Verlauf subset —
 *   its main Bedeutung `ist` with Vorfüllen, Bezeichnung and Unterzeile (ADR-0123 Nachtrag
 *   2026-11-29), then `soll` — and the valve list as in the Raumthermostat
 *   (`lib/heating/valveListFields`), for the valve series, without the Ventilzustand: the chart draws
 *   the valves' level, the state has no place in it.
 * - The widget values are the family's `ansicht` and `inhaltsabstand`
 *   (`lib/heating/heatingValueFields`).
 */
import { heatingBindingFields } from './bindingFields';
import { heatingContentInsetField, heatingViewField } from './heatingValueFields';
import { HISTORY } from './meaningCatalog';
import { heatingValveListFields } from './valveListFields';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Verlauf.
 *
 * @returns Ist with its prefill notice, Bezeichnung, Unterzeile, Soll, then the valve list.
 */
export function historyBindingFields(): RxWidgetInfoAttributesField[] {
    // The Verlauf draws the valves' level alone: its valve list offers no Ventilzustand.
    return [...heatingBindingFields(HISTORY), ...heatingValveListFields({ valveState: false })];
}

/**
 * The widget values of the Verlauf.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function historyValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [heatingViewField(), heatingContentInsetField()];
}
