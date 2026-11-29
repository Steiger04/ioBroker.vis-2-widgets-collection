/**
 * The field module of the Boost und Urlaub: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/boostHolidayFields
 * @remarks
 * - `bezeichnung` and `unterzeile` name the zone in its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 * - The binding — the Boost-und-Urlaub subset with its main Bedeutung `soll` and the valve list —
 *   joins with the type's own ticket; until then the type reads only whether `soll` holds an id.
 * - The widget values are the family's `komfort`, `absenk` (the holiday temperature starts at it),
 *   `ansicht` and `inhaltsabstand` (`lib/heating/heatingValueFields`).
 */
import { heatingContentInsetField, heatingTemperatureFields, heatingViewField } from './heatingValueFields';
import { headerKeys } from './meaningCatalog';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Boost und Urlaub.
 *
 * @returns Bezeichnung and Unterzeile.
 */
export function boostHolidayBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
    ];
}

/**
 * The widget values of the Boost und Urlaub.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function boostHolidayValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), heatingViewField(), heatingContentInsetField()];
}
