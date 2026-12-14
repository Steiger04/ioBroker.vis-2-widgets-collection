/**
 * The field module of the Servicemeldungen: its devices (the device subset, numbered per entry), the
 * central unit's duty cycle, its own Kartenkopf texts and its widget values (spec stage 3 „Was
 * gespeichert wird“, ADR-0118 and ADR-0121 Nachträge 2026-11-29).
 *
 * @module widgets/families/heating/shared/serviceMessagesFields
 * @remarks
 * - Unnumbered `bezeichnung` and `unterzeile` name the widget itself in its Kartenkopf
 *   (ADR-0123 Nachtrag 2026-11-29); a device's name is `bezeichnung{n}`.
 * - The devices come from the list editor (`widgets/families/heating/shared/entryListFields`), declared once
 *   ({@link SERVICE_MESSAGES_ENTRIES}): entry n is the device binding with its number before every
 *   suffix (`erreichbarkeit3`, `funkGeraet3Object`, `bezeichnung3`), counted by `eintragAnzahl`, named
 *   „Gerät n“ without a Bezeichnung and read by the Gerätelesung. Picking `erreichbarkeit{n}` — or
 *   several at once by the multi-pick — prefills the whole device.
 * - The valves are the flat list `ventil{m}` with their entry `ventil{m}Zone` and their optional
 *   Ventilzustand `ventilZustand{m}`, counted by `ventilAnzahl`: the detail of entry n lists and adds
 *   the valves of entry n; the hidden base fields `ventil` and `ventilZustand` make the host
 *   subscribe them.
 * - `dutyCycleZentrale` is a widget binding, not a device's: the central unit's load in its footer.
 * - The Homematic-Zusatz `servicemeldungenZentrale` with its `suchbereich` is a group of its own
 *   (`widgets/families/heating/shared/centralServiceMessagesFields`).
 * - The widget values are those of the size stages, `ansicht` and `inhaltsabstand`
 *   (`widgets/families/shared/stageFields`).
 */
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';
import { meaningIdField } from './bindingFields';
import { CENTRAL_SWITCH } from './centralServiceMessagesFields';
import { heatingEntryListFields } from './entryListFields';
import { entryListDeclarationOf } from './entryListShape';
import { DEVICE, headerKeys } from './meaningCatalog';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { houseTypeDeclarationOf } from './typeDeclaration';
import { heatingValveBaseFields } from './valveListFields';
import { readZone, type ZoneReading } from './zoneReading';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The switch „Geräte ohne Meldung zeigen“: while no Meldung stands, Voll lists the watched devices
 * instead of „Keine Meldungen“; off by default, as the list stood before.
 */
export const QUIET_DEVICES_SWITCH = 'geraeteOhneMeldung';

/** The default name of a device without a Bezeichnung: „Gerät n“. */
export const DEVICE_NAME = 'heating_geraet';

/**
 * The list of the Servicemeldungen, declared once: its entries are devices, each the device binding
 * numbered by its entry, counted by `eintragAnzahl`, its valves referring to it by `ventil{m}Zone`;
 * each entry reads through the one reading of a binding — its Gerätelesung.
 * The fields and the class's Lese-Naht both read it.
 */
export const SERVICE_MESSAGES_ENTRIES = entryListDeclarationOf<ZoneReading>(DEVICE, {
    defaultName: DEVICE_NAME,
    listLabel: 'heating_geraete',
    readEntry: readZone,
});

/**
 * The Servicemeldungen, declared once (ADR-0121 Nachtrag 2026-11-30): its list of devices, valves
 * with their Ventilzustand, „Geräte hinzufügen oder Servicemeldungen der Zentrale einschalten“
 * without a device while the Homematic-Zusatz is off — on, it lists the central unit's devices.
 * Its fields, its class's Lese-Naht and its frame's notice read it.
 */
export const SERVICE_MESSAGES_TYPE = houseTypeDeclarationOf(SERVICE_MESSAGES_ENTRIES, {
    unboundNotice: 'heating_notice_add_devices_or_central',
    unboundWhen: data =>
        numberedListCountOf(SERVICE_MESSAGES_ENTRIES.list, data) === 0 && data[CENTRAL_SWITCH] !== true,
});

/**
 * The binding fields of the Servicemeldungen.
 *
 * @returns Bezeichnung, Unterzeile, the devices with the valves of each, the central unit's duty
 *   cycle and the hidden valve base fields.
 */
export function serviceMessagesBindingFields(): RxWidgetInfoAttributesField[] {
    const header = headerKeys();
    return [
        { name: header.name, type: 'text', label: 'heating_bezeichnung' },
        { name: header.subLine, type: 'text', label: 'heating_unterzeile' },
        ...heatingEntryListFields(SERVICE_MESSAGES_ENTRIES, {
            valves: true,
            valveState: SERVICE_MESSAGES_TYPE.valveState,
        }),
        meaningIdField('dutyCycleZentrale'),
        ...heatingValveBaseFields(SERVICE_MESSAGES_TYPE),
    ];
}

/**
 * The widget values of the Servicemeldungen.
 *
 * @returns `ansicht` (`voll`), `inhaltsabstand` (1.5) and the switch {@link QUIET_DEVICES_SWITCH} (off).
 */
export function serviceMessagesValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        viewField(),
        contentInsetField(),
        { name: QUIET_DEVICES_SWITCH, type: 'checkbox', label: 'heating_geraete_ohne_meldung_zeigen', default: false },
    ];
}
