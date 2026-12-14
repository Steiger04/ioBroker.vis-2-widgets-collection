/**
 * The condition rows of the Gerätestatus in its two groups (stage-3 spec „Gerätestatus (Typ)“,
 * ADR-0119 Nachtrag 2026-11-29, ADR-0124 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/deviceStatusGroups
 * @remarks
 * What a row says comes from the Meldungs-Regel (`widgets/families/heating/shared/deviceMessages`): its displayable value
 * (`deviceRows`) and the level of the Meldung it makes — for a valve the Meldung of its Ventilzustand
 * (`valveMessagesOf`). This module only orders them into the design's groups:
 * - **Funk und Energie:** reachability, earlier radio failure, radio level at the device and at the
 *   central unit, duty cycle, battery;
 * - **Ventil und Gerät:** per valve its level and its Ventilzustand, frost protection, configuration,
 *   firmware update, error code.
 *
 * Only bound rows; a group without one is left out, the valve part without a valve. The battery is
 * one row, as the design shows it: the level where bound, else the low flag, toned
 * as a Hinweis while the flag reads low.
 *
 * Einfach shows three of these values side by side ({@link deviceStatusValues}): the battery as its
 * row says it, the radio level at the device, and the valves' mean level, toned by the worst Meldung
 * of their Ventilzustand. The content and the plan's input share it. Pure; no component.
 */
import {
    deviceRows,
    valveMessagesOf,
    type DeviceRow,
    type MeaningSource,
    type MessageLevel,
} from '@/widgets/families/heating/shared/deviceMessages';
import { formatReading, NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';
import { translate } from '@/lib/translate';

import type { MeaningField } from '@/widgets/families/heating/shared/meaningCatalog';
import type { ValveReading, ZoneReading } from '@/widgets/families/heating/shared/zoneReading';

/** One value part of a row: its text and the level of the Meldung it makes. */
export interface DeviceStatusValue {
    readonly text: string;
    /** Toned as this Meldung; none for a quiet value. */
    readonly tone?: MessageLevel;
}

/** The key of a condition row: its Bedeutung, the battery, or a valve by its number. */
export type DeviceStatusRowKey = MeaningField | 'batterie' | `ventil${number}`;

/** One condition row. */
export interface DeviceStatusRow {
    readonly key: DeviceStatusRowKey;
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

/** The battery's value: the level where bound, else the low flag; toned while the flag reads low. */
function batteryValue(level: DeviceRow | undefined, low: DeviceRow | undefined): DeviceStatusValue | undefined {
    const shown = level ?? low;
    if (!shown) {
        return undefined;
    }
    const tone = low?.message ?? level?.message;
    return { text: shown.text, ...(tone ? { tone } : {}) };
}

/** The battery row of the radio group. */
function batteryRow(level: DeviceRow | undefined, low: DeviceRow | undefined): DeviceStatusRow[] {
    const value = batteryValue(level, low);
    return value ? [{ key: 'batterie', label: translate('heating_messwert_batterie'), values: [value] }] : [];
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

/** The values Einfach shows, in its order. */
export type DeviceStatusValueKey = 'batterie' | 'funk' | 'ventil';

/** One value of Einfach: its key, its label and its value part. */
export interface DeviceStatusReading extends DeviceStatusValue {
    readonly key: DeviceStatusValueKey;
    /** Its label, translated. */
    readonly label: string;
}

/**
 * The values of Einfach: Batterie, Funk, Ventil — the unbound left out.
 *
 * @param device - The Gerätelesung, with its valve mean.
 * @param lang - The host language.
 * @returns The battery as its row says it, the radio level at the device, the reading's valve mean of
 *   the valves that have reported („–“ while none has), toned by the worst Meldung of their Ventilzustand.
 */
export function deviceStatusValues(device: ZoneReading, lang: string): DeviceStatusReading[] {
    const byField = new Map(deviceRows(device, lang).map(row => [row.field, row]));
    const readings: DeviceStatusReading[] = [];
    const battery = batteryValue(byField.get('batteriestand'), byField.get('batterieSchwach'));
    if (battery) {
        readings.push({ key: 'batterie', label: translate('heating_messwert_batterie'), ...battery });
    }
    const radio = byField.get('funkGeraet');
    if (radio) {
        readings.push({ key: 'funk', label: translate('heating_messwert_funk'), ...valueOf(radio) });
    }
    const { valves, valveMean } = device;
    if (valveMean !== undefined) {
        const [message] = valveMessagesOf(valves);
        readings.push({
            key: 'ventil',
            label: translate('heating_messwert_ventil'),
            text: valveMean === null ? NO_VALUE : formatReading(valveMean, 'percent', lang),
            ...(message ? { tone: message.level } : {}),
        });
    }
    return readings;
}
