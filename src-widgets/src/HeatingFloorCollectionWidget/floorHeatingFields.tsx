/**
 * The field module of the Fußbodenheizung: its zones (the room-thermostat subset, numbered per
 * entry), its circuits, its own Kartenkopf name and its widget values (ADR-0121 Nachtrag
 * 2026-11-28, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module HeatingFloorCollectionWidget/floorHeatingFields
 * @remarks
 * - Unnumbered `bezeichnung` and `unterzeile` name the widget itself in its Kartenkopf; a zone's
 *   name is `bezeichnung{n}`.
 * - The zones come from the list editor (`lib/heating/entryListFields`): the list `eintragAnzahl`,
 *   the detail of the selected zone and the hidden base fields of the room-thermostat subset.
 * - The circuits are the flat valve list `ventil{m}` with `ventil{m}Object`, their zone
 *   `ventil{m}Zone` and their label `ventil{m}Bezeichnung` (empty reads „Kreis m“), counted by
 *   `ventilAnzahl`, each with its optional Ventilzustand `ventilZustand{m}` where the type declares
 *   it ({@link heatingCircuitListFields}); the hidden base fields
 *   `ventil` and `ventilZustand` make the host subscribe them. The counter is the circuit list (`HeatingFloorCollectionWidget/CircuitList`): per circuit the valve pick, its label
 *   and its zone, moved and removed with both, appended by a multi-pick without prefill (ADR-0119).
 *   A zone's detail shows no valves of its own: the circuit list assigns them.
 * - The widget values are the family's (`lib/heating/heatingValueFields`) and those of the size
 *   stages (`lib/widgetFamily/stageFields`); they hold for every zone and its dialog.
 */
import { contentInsetField, viewField } from '@/lib/widgetFamily/stageFields';
import { heatingEntryListFields } from '@/lib/heating/entryListFields';
import { entryListDeclarationOf } from '@/lib/heating/entryListShape';
import { heatingTemperatureFields } from '@/lib/heating/heatingValueFields';
import { headerKeys, ROOM_THERMOSTAT } from '@/lib/heating/meaningCatalog';
import { numberedListCountOf } from '@/lib/widgetFamily/numberedList';
import { houseTypeDeclarationOf } from '@/lib/heating/typeDeclaration';
import { VALVE_NUMBERED_LIST } from '@/lib/heating/valveListShape';
import { heatingValveBaseFields, valveCounterField, type ValveListOptions } from '@/lib/heating/valveListFields';
import CircuitList from './CircuitList';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The list of the Fußbodenheizung, declared once: its entries are Heizzonen, each the
 * room-thermostat binding numbered by its entry, counted by `eintragAnzahl`. The fields and the
 * class's Lese-Naht both read it.
 */
export const FLOOR_HEATING_ENTRIES = entryListDeclarationOf(ROOM_THERMOSTAT);

/**
 * The Fußbodenheizung, declared once (ADR-0121 Nachtrag 2026-11-30): its list of Heizzonen, circuits
 * with their Ventilzustand, „Heizkreise hinzufügen“ without a circuit — it shows a distributor, whose
 * circuits draw without a zone. Its fields, its class's Lese-Naht and its frame's notice read it.
 */
export const FLOOR_HEATING_TYPE = houseTypeDeclarationOf(FLOOR_HEATING_ENTRIES, {
    unboundNotice: 'heating_notice_add_circuits',
    unboundWhen: data => numberedListCountOf(VALVE_NUMBERED_LIST, data) === 0,
});

/**
 * The binding fields of the Fußbodenheizung.
 *
 * @returns Bezeichnung, Unterzeile, the zones, the hidden valve base fields and the circuit list.
 */
export function floorHeatingBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
        ...heatingEntryListFields(FLOOR_HEATING_ENTRIES),
        ...heatingCircuitListFields(FLOOR_HEATING_TYPE),
    ];
}

/**
 * The circuits of a Fußbodenheizung: the hidden valve base fields and the circuit list, each circuit
 * with its Ventilzustand where the type declares it.
 *
 * @param options - What each circuit carries: the type declaration (`valveState`).
 * @returns The hidden valve base fields and the circuit counter `ventilAnzahl`.
 */
export function heatingCircuitListFields(options: ValveListOptions = {}): RxWidgetInfoAttributesField[] {
    const { valveState = true } = options;
    return [
        ...heatingValveBaseFields(options),
        valveCounterField('heating_heizkreise_feld', (data, onDataChange, props) => (
            <CircuitList
                data={data}
                onDataChange={onDataChange}
                props={props}
                valveState={valveState}
            />
        )),
    ];
}

/**
 * The widget values of the Fußbodenheizung.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function floorHeatingValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), viewField(), contentInsetField()];
}
