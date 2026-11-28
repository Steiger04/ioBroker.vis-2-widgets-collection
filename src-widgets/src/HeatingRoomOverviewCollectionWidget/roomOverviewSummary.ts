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
 * - the Meldungs-Chip „n Meldungen“ — n counts the entries with a Meldung (the Meldung their status
 *   leads with); `störung` as soon as one entry has a Störung, else `hinweis`; none without.
 */
import { translate } from '../lib/translate';
import { zoneCountText } from '../lib/heating/entryListFields';
import type { KartenkopfChip } from '../lib/heating/Kartenkopf';
import type { ZoneMessage, ZoneStatus } from '../lib/heating/zoneStatus';

/** What one entry contributes. */
export interface EntryReport {
    readonly status: ZoneStatus;
    /** The mean of the entry's valves (`ZoneReading.valveMean`). */
    readonly valveMean: number | null | undefined;
}

/** The counts of the Kartenkopf. */
export interface RoomOverviewSummary {
    /** The number of entries. */
    readonly zones: number;
    /** The entries heating; none while no entry's valve has reported a number. */
    readonly heating?: number;
    /** The entries with a Meldung. */
    readonly messages: number;
    /** The tone of the Meldungs-Chip; none without a Meldung. */
    readonly message?: ZoneMessage;
}

/**
 * Counts the entries.
 *
 * @param entries - What each entry reports, in entry order.
 * @returns The counts.
 */
export function roomOverviewSummary(entries: readonly EntryReport[]): RoomOverviewSummary {
    const valves = entries.flatMap(({ valveMean }) => (typeof valveMean === 'number' ? [valveMean] : []));
    const messages = entries.flatMap(({ status }) => (status.hint?.message ? [status.hint.message] : []));
    const message = messages.includes('störung') ? 'störung' : messages.length ? 'hinweis' : undefined;
    return {
        zones: entries.length,
        ...(valves.length ? { heating: valves.filter(valve => valve > 0).length } : {}),
        messages: messages.length,
        ...(message ? { message } : {}),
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

/**
 * The Meldungs-Chip.
 *
 * @param summary - The counts.
 * @returns The chip; none without a Meldung.
 */
export function messageChip(summary: RoomOverviewSummary): KartenkopfChip | undefined {
    const { messages, message } = summary;
    if (!message) {
        return undefined;
    }
    return {
        text: messages === 1 ? translate('heating_meldungen_eine') : translate('heating_meldungen', String(messages)),
        tone: message,
    };
}
