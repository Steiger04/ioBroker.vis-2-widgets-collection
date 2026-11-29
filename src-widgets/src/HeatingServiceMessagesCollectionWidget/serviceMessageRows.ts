/**
 * What the Servicemeldungen list: one row per (device, cause), their order, the Kartenkopf's count
 * and chip, and the footer's duty cycle (spec stage 3 „Servicemeldungen (Typ)“, ADR-0121 and ADR-0123
 * Nachträge 2026-11-29).
 *
 * @module HeatingServiceMessagesCollectionWidget/serviceMessageRows
 * @remarks
 * - **Rows:** every active Meldung of every listed device, by the Meldungs-Regel
 *   (`lib/heating/deviceMessages`) over its Gerätelesung — so a quiet device lists none. A row names
 *   its device and since when the Meldung holds (its data point's `lc`).
 * - **Order:** Störungen before Hinweise, then the newest first; a Meldung whose `lc` the host does not
 *   know goes last within its level. Rows that tie keep the list's order and the precedence of the
 *   cause table.
 * - **Kartenkopf:** the second line counts the rows and the devices they stand at („n Meldungen an k
 *   Geräten“), without a row the devices watched („k Geräte · keine Meldungen“); the Meldungs-Chip
 *   of the family counts the rows in the tone of the worst, none without a row.
 * - **Footer:** „x % Duty Cycle der Zentrale“ while `dutyCycleZentrale` is bound, „–“ in place of the
 *   value until it reports.
 *
 * Counted from what the devices report, never stored. Pure; no component.
 */
import { translate } from '../lib/translate';
import { messagesOf, type MeaningSource, type MessageCause, type MessageLevel } from '../lib/heating/deviceMessages';
import { messageChip } from '../lib/heating/houseEntries';
import { formatReading, NO_VALUE } from '../lib/heating/readingFormat';

import type { KartenkopfChip } from '../lib/heating/Kartenkopf';
import type { MeaningReading } from '../lib/heating/zoneReading';

/** A listed device: its entry number, its name and its Gerätelesung. */
export interface ListedDevice {
    readonly entry: number;
    readonly name: string;
    readonly reading: MeaningSource;
}

/** One row of the list: one Meldung at one device. */
export interface ServiceMessageRow {
    /** Unique within the list: device and cause. */
    readonly key: string;
    /** The entry number of the listed device it stands at. */
    readonly entry: number;
    readonly cause: MessageCause;
    readonly level: MessageLevel;
    /** The Meldung's text. */
    readonly text: string;
    /** The device's name. */
    readonly device: string;
    /** Since when it holds: its data point's `lc`, where the host knows it. */
    readonly since: number | undefined;
}

/**
 * The rows of the listed devices, in list order and, per device, in the cause table's order.
 *
 * @param devices - The listed devices.
 * @returns One row per active Meldung.
 */
export function deviceMessageRows(devices: readonly ListedDevice[]): ServiceMessageRow[] {
    return devices.flatMap(({ entry, name, reading }) =>
        messagesOf(reading).map(message => ({
            key: `${entry}:${message.cause}`,
            entry,
            cause: message.cause,
            level: message.level,
            text: message.text,
            device: name,
            since: message.since,
        })),
    );
}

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
    readonly chip?: KartenkopfChip;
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
    const at = new Set(rows.map(row => row.entry)).size;
    const text =
        at > 1
            ? translate('heating_meldungen_an_geraeten', String(rows.length), String(at))
            : rows.length === 1
              ? translate('heating_meldungen_an_geraet_eine')
              : translate('heating_meldungen_an_geraet', String(rows.length));
    const chip = messageChip({
        messages: rows.length,
        message: rows.some(row => row.level === 'störung') ? 'störung' : 'hinweis',
    });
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
