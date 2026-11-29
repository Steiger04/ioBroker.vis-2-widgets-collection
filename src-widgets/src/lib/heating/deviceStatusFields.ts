/**
 * The field module of the Gerätestatus: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/deviceStatusFields
 * @remarks
 * - `bezeichnung` and `unterzeile` name the device in its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 * - The binding — the device subset with its main Bedeutung `erreichbarkeit` and the valve list
 *   with their state — joins with the type's own ticket; until then the type reads only whether
 *   `erreichbarkeit` holds an id.
 * - The widget values are the family's `ansicht` and `inhaltsabstand`
 *   (`lib/heating/heatingValueFields`).
 */
import { heatingContentInsetField, heatingViewField } from './heatingValueFields';
import { headerKeys } from './meaningCatalog';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Gerätestatus.
 *
 * @returns Bezeichnung and Unterzeile.
 */
export function deviceStatusBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
    ];
}

/**
 * The widget values of the Gerätestatus.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function deviceStatusValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [heatingViewField(), heatingContentInsetField()];
}
