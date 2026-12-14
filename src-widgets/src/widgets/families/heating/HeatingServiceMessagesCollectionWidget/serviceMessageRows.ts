/**
 * What the Servicemeldungen list: one row per (device, cause), their order, the Kartenkopf's count
 * and chip, and the footer's duty cycle (spec stage 3 „Servicemeldungen (Typ)“, ADR-0121 and ADR-0123
 * Nachträge 2026-11-29).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/serviceMessageRows
 * @remarks
 * - **Rows:** the rows of every listed device's Gerätebefund (`widgets/families/heating/shared/deviceFinding`) — its
 *   Meldungen and, with the Homematic-Zusatz, its Servicemeldungen, one row per cause; a quiet
 *   device lists none. A row names its device by the Gerätebefund and since when it holds (its data
 *   points' `lc`). The Servicemeldungen of no listed device stand at their foreign devices, named
 *   from the central unit, without an entry (not tappable).
 * - **Order:** Störungen before Hinweise, then the newest first; a Meldung whose `lc` the host does not
 *   know goes last within its level. Rows that tie keep the list's order and the precedence of the
 *   cause table.
 * - **Kartenkopf:** the second line counts the rows and the devices they stand at, foreign devices
 *   included („n Meldungen an k Geräten“), without a row the devices watched („k Geräte · keine Meldungen“); the
 *   Meldungs-Chip of the Meldungs-Regel counts the rows in the tone of the worst, none without a row.
 * - **Footer:** „x % Duty Cycle der Zentrale“ while `dutyCycleZentrale` is bound, „–“ in place of the
 *   value until it reports.
 *
 * Counted from what the devices report, never stored. Pure; no component.
 */
import { translate } from '@/core/util/translate';
import {
    messageChip,
    type MessageCause,
    type MessageChip,
    type MessageLevel,
} from '@/widgets/families/heating/shared/deviceMessages';
import type { DeviceFindings, FindingRow } from '@/widgets/families/heating/shared/deviceFinding';
import { formatReading, NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';

import type { MeaningReading } from '@/widgets/families/heating/shared/zoneReading';

/** One row of the list: one Meldung, Servicemeldung or both of one cause at one device. */
export interface ServiceMessageRow {
    /** Unique within the list: device and cause (or Servicemeldung). */
    readonly key: string;
    /** The entry number of the listed device it stands at; none at a foreign device. */
    readonly entry?: number;
    /** Unique per device, listed or foreign: what the Kartenkopf counts devices by. */
    readonly deviceKey: string;
    /** The cause of the core; none for a Servicemeldung of its own. */
    readonly cause?: MessageCause;
    readonly level: MessageLevel;
    /** The Meldung's text. */
    readonly text: string;
    /** The device's name, with its Unterzeile where it has one („Büro · Wandthermostat“). */
    readonly device: string;
    /** Since when it holds: the earliest `lc` of its data points, where the host knows it. */
    readonly since: number | undefined;
    /** Its Servicemeldung, to acknowledge; none for a Meldung of the core alone. */
    readonly serviceMessage?: FindingRow['serviceMessage'];
}

/** A row of a Gerätebefund at a device. */
const rowOf = (message: FindingRow, at: { key: string; entry?: number; device: string }): ServiceMessageRow => ({
    key: `${at.key}:${message.key}`,
    ...(at.entry === undefined ? {} : { entry: at.entry }),
    deviceKey: at.key,
    ...(message.cause ? { cause: message.cause } : {}),
    level: message.level,
    text: message.text,
    device: at.device,
    since: message.since,
    ...(message.serviceMessage ? { serviceMessage: message.serviceMessage } : {}),
});

/**
 * How a row and a device without a Meldung name a listed device: its name, with its Unterzeile after a
 * „ · “ where it has one.
 *
 * @param name - The device's name (Bezeichnung, else device object, else „Gerät n“).
 * @param subLine - Its Unterzeile, if any.
 * @returns The label.
 */
export const deviceLabel = (name: string, subLine?: string): string => (subLine ? `${name} · ${subLine}` : name);

/**
 * The rows of the Gerätebefunde: the listed devices' in list order and, per device, in its rows'
 * order; then the foreign devices', by device in their order.
 *
 * @param findings - The Gerätebefunde of the listed and the foreign devices.
 * @returns One row per row of a Gerätebefund, named by its device.
 */
export function findingRows(findings: DeviceFindings): ServiceMessageRow[] {
    // The Unterzeile tells devices of one room apart: the pick prefills the room as Bezeichnung.
    const listedRows = findings.devices.flatMap(({ entry, name, subLine, rows }) =>
        rows.map(message =>
            rowOf(message, {
                key: `${entry}`,
                ...(entry === undefined ? {} : { entry }),
                device: deviceLabel(name, subLine),
            }),
        ),
    );
    const foreignRows = findings.foreign.flatMap(({ id, name, rows }) =>
        rows.map(message => rowOf(message, { key: `zentrale:${id}`, device: name })),
    );
    return [...listedRows, ...foreignRows];
}

/**
 * Whether a row's Servicemeldung is open: acknowledgeable.
 *
 * @param row - The row.
 */
export const acknowledgeable = (row: ServiceMessageRow): boolean => row.serviceMessage?.status === 'offen';

/**
 * The rows in the list's order: Störungen before Hinweise, then the newest first.
 *
 * @param rows - The rows.
 * @returns A sorted copy; ties keep their order.
 */
export function sortedRows(rows: readonly ServiceMessageRow[]): ServiceMessageRow[] {
    const rank = (row: ServiceMessageRow): number => (row.level === 'störung' ? 0 : 1);
    return [...rows].sort(
        (a, b) => rank(a) - rank(b) || (b.since ?? Number.NEGATIVE_INFINITY) - (a.since ?? Number.NEGATIVE_INFINITY),
    );
}

/** The Kartenkopf's count of the Meldungen. */
export interface ServiceMessagesSummary {
    /** The second line's count. */
    readonly text: string;
    /** The Meldungs-Chip; none without a row. */
    readonly chip?: MessageChip;
}

/**
 * Counts the rows for the Kartenkopf.
 *
 * @param rows - The rows.
 * @param devices - The number of listed devices.
 * @returns The count and the chip.
 */
export function serviceMessagesSummary(rows: readonly ServiceMessageRow[], devices: number): ServiceMessagesSummary {
    if (rows.length === 0) {
        const text =
            devices === 0
                ? ''
                : devices === 1
                  ? translate('heating_geraet_keine_meldungen')
                  : translate('heating_geraete_keine_meldungen', String(devices));
        return { text };
    }
    const at = new Set(rows.map(row => row.deviceKey)).size;
    const text =
        at > 1
            ? translate('heating_meldungen_an_geraeten', String(rows.length), String(at))
            : rows.length === 1
              ? translate('heating_meldungen_an_geraet_eine')
              : translate('heating_meldungen_an_geraet', String(rows.length));
    const chip = messageChip(rows);
    return { text, ...(chip ? { chip } : {}) };
}

/**
 * The footer's duty cycle of the central unit.
 *
 * @param reading - The one-field reading of `dutyCycleZentrale`.
 * @param lang - The host language.
 * @returns „x % Duty Cycle der Zentrale“; none while unbound.
 */
export function dutyCycleFooter(reading: MeaningReading, lang: string): string | undefined {
    if (reading.kind === 'unbound') {
        return undefined;
    }
    const value = reading.number === undefined ? NO_VALUE : formatReading(reading.number, 'percent', lang, '%');
    return translate('heating_duty_cycle_zentrale_fuss', value);
}
