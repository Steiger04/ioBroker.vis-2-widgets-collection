/**
 * The field module of the Boost und Urlaub: its binding and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/boostHolidayFields
 * @remarks
 * - `bezeichnung` and `unterzeile` name the zone in its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 * - The binding is the Boost-und-Urlaub subset of the meaning catalogue (`BOOST_HOLIDAY`: the
 *   Raumthermostat's with its main Bedeutung `soll`, plus `boostDauer`, `urlaubBeginn`,
 *   `urlaubTemperatur`) from the binding building block (`lib/heating/bindingFields`), unnumbered —
 *   one Heizzone — and the valve list as in the Raumthermostat (`lib/heating/valveListFields`).
 * - The widget values are the family's `komfort`, `absenk` (the holiday temperature starts at it),
 *   `ansicht` and `inhaltsabstand` (`lib/heating/heatingValueFields`).
 */
import { heatingBindingFields } from './bindingFields';
import { heatingContentInsetField, heatingTemperatureFields, heatingViewField } from './heatingValueFields';
import { BOOST_HOLIDAY } from './meaningCatalog';
import { heatingValveListFields } from './valveListFields';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The binding fields of the Boost und Urlaub.
 *
 * @returns Main Bedeutung, Bezeichnung, Unterzeile, the other Bedeutungen, then the valve list.
 */
export function boostHolidayBindingFields(): RxWidgetInfoAttributesField[] {
    return [...heatingBindingFields(BOOST_HOLIDAY), ...heatingValveListFields()];
}

/**
 * The widget values of the Boost und Urlaub.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function boostHolidayValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), heatingViewField(), heatingContentInsetField()];
}
