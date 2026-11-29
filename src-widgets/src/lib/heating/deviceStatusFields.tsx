/**
 * The field module of the Gerätestatus: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/deviceStatusFields
 * @remarks
 * - The binding is the device subset (`DEVICE`) through the family's binding building block
 *   (`lib/heating/bindingFields`), unnumbered — a Gerätestatus binds one device: the main Bedeutung
 *   `erreichbarkeit`, whose pick prefills the whole device (ADR-0119 Nachtrag 2026-11-29), with its
 *   prefill notice, Bezeichnung and Unterzeile (ADR-0123 Nachtrag 2026-11-29), then the Wartungs-
 *   Bedeutungen with their Wertezuordnungen.
 * - Then the valve list as the Raumthermostat's (`lib/heating/valveListFields`): flat, without a zone
 *   reference, each valve with its optional Ventilzustand.
 * - The widget values are the family's `ansicht` and `inhaltsabstand`
 *   (`lib/heating/heatingValueFields`).
 */
import { heatingBindingFields } from './bindingFields';
import { heatingContentInsetField, heatingViewField } from './heatingValueFields';
import { DEVICE } from './meaningCatalog';
import { heatingValveListFields } from './valveListFields';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Gerätestatus.
 *
 * @returns Main Bedeutung, Bezeichnung, Unterzeile, the other Bedeutungen, then the valve list.
 */
export function deviceStatusBindingFields(): RxWidgetInfoAttributesField[] {
    return [...heatingBindingFields(DEVICE), ...heatingValveListFields()];
}

/**
 * The widget values of the Gerätestatus.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function deviceStatusValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [heatingViewField(), heatingContentInsetField()];
}
