/**
 * The field module of the Raumthermostat: its binding (the room-thermostat subset of the meaning
 * catalogue and the valve list) and its widget values.
 *
 * @module HeatingThermostatCollectionWidget/thermostatFields
 * @remarks
 * The binding comes from the binding building block (`lib/heating/bindingFields`,
 * `lib/heating/valveListFields`), unnumbered: a Raumthermostat binds one room. The widget values are
 * stored in user projects from the first release on and are the family's
 * (`lib/heating/heatingValueFields`) and those of the size stages (`lib/widgetFamily/stageFields`):
 * - `komfort` / `absenk` — the comfort and setback temperatures the pills write into `soll`;
 * - `ansicht` — the upper bound of the size stages (ADR-0122): `voll` allows every stage, `einfach`
 *   stops at Einfach;
 * - `inhaltsabstand` — the Inhaltsabstand inside the card in the theme's spacing units (ADR-0122
 *   Nachtrag 2026-11-27, `lib/widgetFamily/contentInset`).
 */
import { contentInsetField, viewField } from '@/lib/widgetFamily/stageFields';
import { heatingBindingFields } from '@/lib/heating/bindingFields';
import { heatingTemperatureFields } from '@/lib/heating/heatingValueFields';
import { ROOM_THERMOSTAT } from '@/lib/heating/meaningCatalog';
import { mainObjectMissing, singleTypeDeclarationOf } from '@/lib/heating/typeDeclaration';
import { heatingValveListFields } from '@/lib/heating/valveListFields';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The Raumthermostat, declared once (ADR-0121 Nachtrag 2026-11-30): one Heizzone with `soll` as its
 * main Bedeutung, valves with their Ventilzustand, „Sollwert-Datenpunkt wählen“ without a usable
 * set-point object (its content draws from it).
 * Its fields, its class's Lese-Naht and its frame's notice read it.
 */
export const THERMOSTAT_TYPE = singleTypeDeclarationOf(ROOM_THERMOSTAT, {
    unboundNotice: 'heating_notice_choose_setpoint',
    unboundWhen: mainObjectMissing(ROOM_THERMOSTAT),
});

/**
 * The binding fields of the Raumthermostat.
 *
 * @returns Main Bedeutung, Bezeichnung, Unterzeile, the other Bedeutungen, then the valve list.
 */
export function thermostatBindingFields(): RxWidgetInfoAttributesField[] {
    return [...heatingBindingFields(THERMOSTAT_TYPE.subset), ...heatingValveListFields(THERMOSTAT_TYPE)];
}

/**
 * The widget values of the Raumthermostat.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function thermostatValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), viewField(), contentInsetField()];
}
