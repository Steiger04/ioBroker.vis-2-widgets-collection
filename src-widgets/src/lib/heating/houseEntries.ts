/**
 * The list entries of a house type as they read right now, and the Meldungs-Chip they add up to
 * (ADR-0121 Nachtrag 2026-11-28, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module lib/heating/houseEntries
 * @remarks
 * One reading for every house type — the Raumübersicht and the Fußbodenheizung show the same
 * entries, each a Heizzone:
 * - entries n = 1 … `eintragAnzahl`, each read through its own Heizzonen-Lesung (`zoneReading`,
 *   bound to n) and the shared status rule (`zoneStatus`); an entry without a Bezeichnung is named
 *   „Heizzone n“;
 * - the Meldungs-Chip „n Meldungen“ — n counts the entries with a Meldung (the Meldung their status
 *   leads with); `störung` as soon as one entry has a Störung, else `hinweis`; none without.
 *
 * Counted from what the entries report, never stored. Pure; no component.
 */
import { translate } from '../translate';
import { headerKeys } from './meaningCatalog';
import { entryCountOf } from './meaningPick';
import { readZone, type StateValues, type ZoneReading } from './zoneReading';
import { zoneStatus, type ZoneMessage, type ZoneStatus, type ZoneStatusContext } from './zoneStatus';
import type { KartenkopfChip } from './Kartenkopf';

import type { WidgetData } from '@iobroker/types-vis-2';

/** One list entry as it reads right now. */
export interface HouseEntry {
    /** The entry number. */
    readonly entry: number;
    /** Its Bezeichnung, else „Heizzone n“. */
    readonly name: string;
    /** Its Heizzonen-Lesung. */
    readonly zone: ZoneReading;
    /** Its status. */
    readonly status: ZoneStatus;
}

/**
 * Reads the list entries of a house type.
 *
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param values - The host's values map.
 * @param context - When the status is read.
 * @returns The entries in entry order.
 */
export function readHouseEntries(data: WidgetData, values: StateValues, context: ZoneStatusContext): HouseEntry[] {
    return Array.from({ length: entryCountOf(data) }, (_, index) => {
        const entry = index + 1;
        const zone = readZone(data, values, entry);
        const name = data[headerKeys(entry).name];
        return {
            entry,
            name: typeof name === 'string' && name ? name : translate('heating_heizzone', String(entry)),
            zone,
            status: zoneStatus(zone, context),
        };
    });
}

/** The Meldungen of the entries. */
export interface ZoneMessages {
    /** The entries with a Meldung. */
    readonly messages: number;
    /** The tone of the Meldungs-Chip; none without a Meldung. */
    readonly message?: ZoneMessage;
}

/**
 * Counts the Meldungen of the entries.
 *
 * @param statuses - The status of each entry.
 * @returns The entries with a Meldung and the chip's tone.
 */
export function zoneMessages(statuses: readonly ZoneStatus[]): ZoneMessages {
    const messages = statuses.flatMap(({ hint }) => (hint?.message ? [hint.message] : []));
    const message = messages.includes('störung') ? 'störung' : messages.length ? 'hinweis' : undefined;
    return { messages: messages.length, ...(message ? { message } : {}) };
}

/**
 * The Meldungs-Chip.
 *
 * @param counts - The Meldungen of the entries.
 * @returns The chip; none without a Meldung.
 */
export function messageChip(counts: ZoneMessages): KartenkopfChip | undefined {
    const { messages, message } = counts;
    if (!message) {
        return undefined;
    }
    return {
        text: messages === 1 ? translate('heating_meldungen_eine') : translate('heating_meldungen', String(messages)),
        tone: message,
    };
}
