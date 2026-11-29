/**
 * The field module of the Servicemeldungen: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/serviceMessagesFields
 * @remarks
 * - Unnumbered `bezeichnung` and `unterzeile` name the widget itself in its Kartenkopf
 *   (ADR-0123 Nachtrag 2026-11-29); a device's name is `bezeichnung{n}`.
 * - The devices — list entries of the device subset counted by `eintragAnzahl` —, the central unit's
 *   `dutyCycleZentrale` and the Homematic-Zusatz `servicemeldungenZentrale` with its `suchbereich`
 *   join with the type's own tickets; until then the type reads only the counter and the switch.
 * - The widget values are the family's `ansicht` and `inhaltsabstand`
 *   (`lib/heating/heatingValueFields`).
 */
import { heatingContentInsetField, heatingViewField } from './heatingValueFields';
import { headerKeys } from './meaningCatalog';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Servicemeldungen.
 *
 * @returns Bezeichnung and Unterzeile.
 */
export function serviceMessagesBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
    ];
}

/**
 * The widget values of the Servicemeldungen.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function serviceMessagesValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [heatingViewField(), heatingContentInsetField()];
}
