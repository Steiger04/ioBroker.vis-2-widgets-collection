/**
 * The condition rows of the Gerätestatus in its two groups (stage-3 spec „Gerätestatus (Typ)“,
 * ADR-0119 Nachtrag 2026-11-29, ADR-0124 Nachtrag 2026-11-29).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusGroups
 * @remarks
 * What a row says comes from the Meldungs-Regel (`lib/heating/deviceMessages`): its displayable value
 * (`deviceRows`) and the level of the Meldung it makes — for a valve the Meldung of its Ventilzustand
 * (`valveMessagesOf`). This module only orders them into the design's groups:
 * - **Funk und Energie:** reachability, earlier radio failure, radio level at the device and at the
 *   central unit, duty cycle, battery;
 * - **Ventil und Gerät:** per valve its level and its Ventilzustand, frost protection, configuration,
 *   firmware update, error code.
 *
 * Only bound rows; a group without one is left out, the valve part without a valve. The battery is
 * one row (Protokoll: Selbstentscheidung ticket 08): the level where bound, else the low flag, toned
 * as a Hinweis while the flag reads low. Pure; no component.
 */
import {
    deviceRows,
    valveMessagesOf,
    type DeviceRow,
    type MeaningSource,
    type MessageLevel,
} from '../lib/heating/deviceMessages';
import { formatReading, NO_VALUE } from '../lib/heating/readingFormat';
import { translate } from '../lib/translate';

import type { MeaningField } from '../lib/heating/meaningCatalog';
import type { ValveReading } from '../lib/heating/zoneReading';

/** One value part of a row: its text and the level of the Meldung it makes. */
export interface DeviceStatusValue {
    readonly text: string;
    /** Toned as this Meldung; none for a quiet value. */
    readonly tone?: MessageLevel;
}

/** One condition row. */
export interface DeviceStatusRow {
    /** The row's key: its Bedeutung, `batterie`, or `ventil{m}`. */
    readonly key: string;
    /** Its label, translated. */
    readonly label: string;
    /** Its value parts: one, a valve's level and Ventilzustand two. */
    readonly values: readonly DeviceStatusValue[];
}

/** The two groups of the design. */
export type DeviceStatusGroupKey = 'funk' | 'ventil';

/** One group with its rows. */
export interface DeviceStatusGroup {
    readonly key: DeviceStatusGroupKey;
    /** Its heading, translated. */
    readonly label: string;
    readonly rows: readonly DeviceStatusRow[];
}

/** The row label of each Bedeutung shown on its own (literal keys for the code scan against `en.json`). */
const ROW_LABELS: Readonly<Partial<Record<MeaningField, string>>> = {
    erreichbarkeit: 'heating_erreichbarkeit',
    funkausfallFrueher: 'heating_funkausfall_frueher',
    funkGeraet: 'heating_zeile_funk_geraet',
    funkZentrale: 'heating_zeile_funk_zentrale',
    dutyCycle: 'heating_zeile_duty_cycle',
    frostschutz: 'heating_frostschutz',
    konfigurationAusstehend: 'heating_zeile_konfiguration',
    firmware: 'heating_firmware',
    fehlercode: 'heating_fehlercode',
};

/** The radio group's rows before the battery, in the design's order. */
const RADIO_ROWS: readonly MeaningField[] = [
    'erreichbarkeit',
    'funkausfallFrueher',
    'funkGeraet',
    'funkZentrale',
    'dutyCycle',
];

/** The device group's rows after the valves, in the design's order. */
const DEVICE_ROWS: readonly MeaningField[] = ['frostschutz', 'konfigurationAusstehend', 'firmware', 'fehlercode'];

/** A value part from a state row. */
const valueOf = (row: DeviceRow): DeviceStatusValue => ({
    text: row.text,
    ...(row.message ? { tone: row.message } : {}),
});

/** The battery row: the level where bound, else the low flag; toned while the flag reads low. */
function batteryRow(level: DeviceRow | undefined, low: DeviceRow | undefined): DeviceStatusRow[] {
    const shown = level ?? low;
    if (!shown) {
        return [];
    }
    const tone = low?.message ?? level?.message;
    return [
        {
            key: 'batterie',
            label: translate('heating_messwert_batterie'),
            values: [{ text: shown.text, ...(tone ? { tone } : {}) }],
        },
    ];
}

/** A valve's row: its level, and its Ventilzustand where bound, toned by the Meldung it makes. */
function valveRow(valve: ValveReading, lang: string): DeviceStatusRow {
    const level: DeviceStatusValue = {
        text: valve.level === undefined ? NO_VALUE : formatReading(valve.level, 'percent', lang),
    };
    const [message] = valveMessagesOf([valve]);
    const state: DeviceStatusValue[] =
        valve.condition.kind === 'unbound'
            ? []
            : [{ text: valve.condition.text, ...(message ? { tone: message.level } : {}) }];
    return {
        key: `ventil${valve.m}`,
        label: translate('heating_zeile_ventil', String(valve.m)),
        values: [level, ...state],
    };
}

/**
 * The condition rows of a device in the design's two groups.
 *
 * @param device - The Gerätelesung.
 * @param lang - The host language.
 * @returns The groups with at least one bound row, in the design's order.
 */
export function deviceStatusGroups(device: MeaningSource, lang: string): DeviceStatusGroup[] {
    const byField = new Map(deviceRows(device, lang).map(row => [row.field, row]));
    const single = (fields: readonly MeaningField[]): DeviceStatusRow[] =>
        fields.flatMap(field => {
            const row = byField.get(field);
            const label = ROW_LABELS[field];
            return row && label ? [{ key: field, label: translate(label), values: [valueOf(row)] }] : [];
        });

    const groups: DeviceStatusGroup[] = [
        {
            key: 'funk',
            label: translate('heating_gruppe_funk_energie'),
            rows: [...single(RADIO_ROWS), ...batteryRow(byField.get('batteriestand'), byField.get('batterieSchwach'))],
        },
        {
            key: 'ventil',
            label: translate('heating_gruppe_ventil_geraet'),
            rows: [...device.valves.map(valve => valveRow(valve, lang)), ...single(DEVICE_ROWS)],
        },
    ];
    return groups.filter(group => group.rows.length > 0);
}
