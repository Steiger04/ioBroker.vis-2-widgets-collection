/**
 * The field module of the Raumübersicht: its entries (the room-thermostat subset, numbered per
 * entry), its own Kartenkopf name and its widget values (ADR-0121 Nachtrag 2026-11-28, ADR-0123
 * Nachtrag 2026-11-28).
 *
 * @module HeatingRoomOverviewCollectionWidget/roomOverviewFields
 * @remarks
 * - Unnumbered `bezeichnung` and `unterzeile` name the widget itself in its Kartenkopf; an entry's
 *   name is `bezeichnung{n}`.
 * - The entries come from the list editor (`lib/heating/entryListFields`): the list `eintragAnzahl`,
 *   the detail of the selected entry and the hidden base fields of the room-thermostat subset.
 * - The valves are the flat list `ventil{m}` with their zone `ventil{m}Zone`, counted by
 *   `ventilAnzahl`: the detail of entry n lists and adds the valves of zone n (the list editor's
 *   `valves` option), each with its optional Ventilzustand `ventilZustand{m}`; the hidden base
 *   fields `ventil` and `ventilZustand` make the host subscribe them.
 * - The widget values are the family's (`lib/heating/heatingValueFields`) and those of the size
 *   stages (`lib/widgetFamily/stageFields`); they hold for every entry and its dialog.
 */
import { contentInsetField, viewField } from '@/lib/widgetFamily/stageFields';
import { heatingEntryListFields } from '@/lib/heating/entryListFields';
import { entryListDeclarationOf } from '@/lib/heating/entryListShape';
import { heatingTemperatureFields } from '@/lib/heating/heatingValueFields';
import { headerKeys, ROOM_THERMOSTAT } from '@/lib/heating/meaningCatalog';
import { houseTypeDeclarationOf } from '@/lib/heating/typeDeclaration';
import { heatingValveBaseFields } from '@/lib/heating/valveListFields';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The list of the Raumübersicht, declared once: its entries are Heizzonen, each the room-thermostat
 * binding numbered by its entry, counted by `eintragAnzahl`. The fields and the class's Lese-Naht
 * both read it.
 */
export const ROOM_OVERVIEW_ENTRIES = entryListDeclarationOf(ROOM_THERMOSTAT);

/**
 * The Raumübersicht, declared once (ADR-0121 Nachtrag 2026-11-30): its list of Heizzonen, valves with
 * their Ventilzustand, „Heizzonen hinzufügen“ without an entry. Its fields, its class's Lese-Naht and
 * its frame's notice read it.
 */
export const ROOM_OVERVIEW_TYPE = houseTypeDeclarationOf(ROOM_OVERVIEW_ENTRIES, {
    unboundNotice: 'heating_notice_add_zones',
});

/**
 * The binding fields of the Raumübersicht.
 *
 * @returns Bezeichnung, Unterzeile, the entries with the valves of each zone, and the hidden valve
 *   base fields.
 */
export function roomOverviewBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
        ...heatingEntryListFields(ROOM_OVERVIEW_ENTRIES, { valves: true, valveState: ROOM_OVERVIEW_TYPE.valveState }),
        ...heatingValveBaseFields(ROOM_OVERVIEW_TYPE),
    ];
}

/**
 * The widget values of the Raumübersicht.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function roomOverviewValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), viewField(), contentInsetField()];
}
