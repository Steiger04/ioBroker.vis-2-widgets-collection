/**
 * Gerätelesung: what the bound data of one device say right now — the counterpart of the
 * Heizzonen-Lesung for the Gerätestatus and each entry of the Servicemeldungen (stage-3 spec
 * „Gemeinsame Bausteine“ Nr. 3, Protokoll Q31; ADR-0119 Nachtrag 2026-11-29).
 *
 * @module lib/heating/deviceReading
 * @remarks
 * Bound once to the widget data, the host's values and the entry number ({@link readDevice}), it
 * answers per Bedeutung with the same one-field reading as the Heizzonen-Lesung (`readMeaning`):
 * bound or not and whether it has reported, its value, object and Wertezuordnung, its neutral value,
 * `lc` and display text. A single device (the Gerätestatus) reads without an entry number, a list
 * entry with its number; the numbered keys follow the family's one numbering rule (ADR-0121).
 *
 * Beside them it lists the device's bound valves as the Heizzonen-Lesung reads them — every bound
 * valve of a single device, only the valves of zone `n` for entry `n` — each on its own instead of
 * their mean, with its Ventilzustand. What the readings mean as Meldungen is the Meldungs-Regel's call
 * (`lib/heating/deviceMessages`).
 */
import { readBoundValves, readMeaning, type MeaningReading, type StateValues, type ValveReading } from './zoneReading';

import type { MeaningField } from './meaningCatalog';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The Gerätelesung of one device. */
export interface DeviceReading {
    /**
     * Reads one Bedeutung of the device.
     *
     * @param field - The Bedeutung.
     * @returns What the device's data say about it.
     */
    readonly meaning: (field: MeaningField) => MeaningReading;
    /** The device's bound valves, in valve order. */
    readonly valves: readonly ValveReading[];
}

/**
 * Binds the Gerätelesung to one device.
 *
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param values - The host's values map.
 * @param entry - The entry number of a list entry (ADR-0121); none for a single device.
 * @returns The device's reading; each Bedeutung is read once, on first ask, the valves on first ask.
 */
export function readDevice(data: WidgetData, values: StateValues, entry?: number): DeviceReading {
    const read = new Map<MeaningField, MeaningReading>();
    let valves: readonly ValveReading[] | undefined;
    return {
        meaning: field => {
            let reading = read.get(field);
            if (!reading) {
                reading = readMeaning(data, values, field, entry);
                read.set(field, reading);
            }
            return reading;
        },
        get valves() {
            valves ??= readBoundValves(data, values, entry);
            return valves;
        },
    };
}
