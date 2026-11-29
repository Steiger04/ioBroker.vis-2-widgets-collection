/**
 * The Zusammenfassung and the Meldungs-Chip of the Raumübersicht's Kartenkopf (ADR-0123 Nachtrag
 * 2026-11-28).
 *
 * @module HeatingRoomOverviewCollectionWidget/roomOverviewSummary
 * @remarks
 * Counted from what the entries report, never stored:
 * - „n Heizzonen · k heizen“ — k counts the entries whose valve mean is above 0 (a reported valve,
 *   not the chip, which an open window or a Boost takes over); while no entry has a valve that
 *   reported a number the heating part is left out, it would claim what nothing reported;
 * - the entries with a bound valve (reported or not), against which the count tile counts „k of n“
 *   (Nachtrag 2026-11-29 „Zählkachel ohne Ventile“): an entry without a valve can say nothing about
 *   heating;
 * - the Meldungen of the entries for the Meldungs-Chip, counted by the house types' shared rule
 *   (`lib/heating/houseEntries`).
 */
import { translate } from '../lib/translate';
import { zoneMessages, type ZoneMessages } from '../lib/heating/houseEntries';
import type { ZoneStatus } from '../lib/heating/zoneStatus';

/**
 * The number of list entries in words: „1 heating zone“, „3 heating zones“.
 *
 * @param count - The number of entries.
 * @returns The translated text.
 */
const zoneCountText = (count: number): string =>
    count === 1 ? translate('heating_heizzonen_eine') : translate('heating_heizzonen', String(count));

/** What one entry contributes. */
export interface EntryReport {
    readonly status: ZoneStatus;
    /** The mean of the entry's valves (`ZoneReading.valveMean`). */
    readonly valveMean: number | null | undefined;
}

/** The counts of the Kartenkopf. */
export interface RoomOverviewSummary extends ZoneMessages {
    /** The number of entries. */
    readonly zones: number;
    /** The entries heating; none while no entry's valve has reported a number. */
    readonly heating?: number;
    /** The entries with a bound valve, reported or not. */
    readonly valved: number;
}

/**
 * Counts the entries.
 *
 * @param entries - What each entry reports, in entry order.
 * @returns The counts.
 */
export function roomOverviewSummary(entries: readonly EntryReport[]): RoomOverviewSummary {
    const valves = entries.flatMap(({ valveMean }) => (typeof valveMean === 'number' ? [valveMean] : []));
    return {
        zones: entries.length,
        valved: entries.filter(({ valveMean }) => valveMean !== undefined).length,
        ...(valves.length ? { heating: valves.filter(valve => valve > 0).length } : {}),
        ...zoneMessages(entries.map(({ status }) => status)),
    };
}

/**
 * The Zusammenfassung in words.
 *
 * @param summary - The counts.
 * @returns „3 heating zones · 2 heating“.
 */
export function summaryText(summary: RoomOverviewSummary): string {
    const { zones, heating } = summary;
    const heatingText =
        heating === undefined
            ? undefined
            : heating === 1
              ? translate('heating_heizen_eine')
              : translate('heating_heizen', String(heating));
    return [zoneCountText(zones), heatingText].filter(Boolean).join(' · ');
}
