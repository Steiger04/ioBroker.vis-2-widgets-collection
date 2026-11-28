/**
 * The field module of the Fußbodenheizung: its zones (the room-thermostat subset, numbered per
 * entry), its circuits, its own Kartenkopf name and its widget values (ADR-0121 Nachtrag
 * 2026-11-28, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module lib/heating/floorHeatingFields
 * @remarks
 * - Unnumbered `bezeichnung` and `unterzeile` name the widget itself in its Kartenkopf; a zone's
 *   name is `bezeichnung{n}`.
 * - The zones come from the list editor (`lib/heating/entryListFields`): the list `eintragAnzahl`,
 *   the detail of the selected zone and the hidden base fields of the room-thermostat subset.
 * - The circuits are the flat valve list `ventil{m}` with `ventil{m}Object`, their zone
 *   `ventil{m}Zone` and their label `ventil{m}Bezeichnung` (empty reads „Kreis m“), counted by
 *   `ventilAnzahl`; the hidden base field `ventil` makes the host subscribe them. For now the
 *   counter states the number of circuits; the circuit list takes its place.
 * - The widget values are the family's (`lib/heating/heatingValueFields`) and hold for every zone
 *   and its dialog.
 */
import { Typography } from '@mui/material';

import { guardWidgetData } from '../fieldFactories';
import { translate } from '../translate';
import { heatingEntryListFields } from './entryListFields';
import { heatingContentInsetField, heatingTemperatureFields, heatingViewField } from './heatingValueFields';
import { headerKeys, ROOM_THERMOSTAT, VALVE_LIST } from './meaningCatalog';
import { heatingValveBaseField } from './valveListFields';
import { valveCountOf } from './valveListShape';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The number of circuits in words: „1 heating circuit“, „12 heating circuits“.
 *
 * @param count - The number of circuits.
 * @returns The translated text.
 */
export const circuitCountText = (count: number): string =>
    count === 1 ? translate('heating_heizkreise_eine') : translate('heating_heizkreise', String(count));

/**
 * The binding fields of the Fußbodenheizung.
 *
 * @returns Bezeichnung, Unterzeile, the zones, the hidden valve base field and the circuit counter.
 */
export function floorHeatingBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
        ...heatingEntryListFields(ROOM_THERMOSTAT),
        heatingValveBaseField(),
        {
            name: VALVE_LIST.counter,
            type: 'custom',
            label: 'heating_heizkreise_feld',
            noBinding: true,
            // A whole number within the host's digit rule; anything else reads as unset, i.e. no circuit.
            default: 0,
            storedValue: { whole: { min: 0, max: VALVE_LIST.max } },
            component: guardWidgetData((_field: unknown, data) => (
                <Typography
                    variant="body2"
                    data-heating-circuit-count=""
                >
                    {circuitCountText(valveCountOf(data))}
                </Typography>
            )),
        } as ExtendedField,
    ];
}

/**
 * The widget values of the Fußbodenheizung.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function floorHeatingValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), heatingViewField(), heatingContentInsetField()];
}
