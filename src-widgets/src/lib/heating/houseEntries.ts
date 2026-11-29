/**
 * The list entries of a house type as they read right now, and the Meldungs-Chip they add up to
 * (ADR-0121 Nachtrag 2026-11-28, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module lib/heating/houseEntries
 * @remarks
 * One reading for every house type ({@link readListEntries}: entry number, name and the
 * declaration's reading); the Raumübersicht and the Fußbodenheizung show the same entries, each a
 * Heizzone:
 * - entries n = 1 … `eintragAnzahl`, each read through the list declaration's entry reading — the
 *   Heizzonen-Lesung (`zoneReading`, bound to n) — and the shared status rule (`zoneStatus`); an
 *   entry without a Bezeichnung is named by the declaration's default name, „Heizzone n“;
 * - the Meldungs-Chip „n Meldungen“ — n counts the entries with a Meldung (the Meldung their status
 *   leads with); `störung` as soon as one entry has a Störung, else `hinweis`; none without.
 *
 * Counted from what the entries report, never stored. Pure; no component.
 */
import { translate } from '../translate';
import { entryName } from './entryName';
import { entryCountOf } from './entryListShape';
import type { EntryListDeclaration } from './entryListShape';
import type { StateValues, ZoneReading } from './zoneReading';
import { zoneStatus, type ZoneMessage, type ZoneStatus, type ZoneStatusContext } from './zoneStatus';
import type { KartenkopfChip } from './Kartenkopf';

import type { WidgetData } from '@iobroker/types-vis-2';

/** One list entry of any Haus-Typ as it reads right now: its number, its name and its reading. */
export interface ListEntry<Reading> {
    /** The entry number. */
    readonly entry: number;
    /** Its Bezeichnung, else the declaration's default name („Heizzone n“, „Gerät n“). */
    readonly name: string;
    /** Its reading through the declaration: a Heizzonen-Lesung, a Gerätelesung. */
    readonly reading: Reading;
}

/**
 * Reads the list entries of a Haus-Typ, n = 1 … `eintragAnzahl`, through its declaration.
 *
 * @param declaration - The type's list declaration: its entry reading and default name.
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param values - The host's values map.
 * @returns The entries in entry order.
 */
export function readListEntries<Reading>(
    declaration: EntryListDeclaration<Reading>,
    data: WidgetData,
    values: StateValues,
): ListEntry<Reading>[] {
    return Array.from({ length: entryCountOf(data) }, (_, index) => {
        const entry = index + 1;
        return {
            entry,
            name: entryName(data, entry, declaration.defaultName),
            reading: declaration.readEntry(data, values, entry),
        };
    });
}

/** One list entry of a house type of Heizzonen as it reads right now. */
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
 * Reads the list entries of a house type of Heizzonen.
 *
 * @param declaration - The type's list declaration: its entry reading and default name.
 * @param data - The widget data as the widget reads it (with the Lese-Naht's objects and mappings).
 * @param values - The host's values map.
 * @param context - When the status is read.
 * @returns The entries in entry order.
 */
export function readHouseEntries(
    declaration: EntryListDeclaration,
    data: WidgetData,
    values: StateValues,
    context: ZoneStatusContext,
): HouseEntry[] {
    return readListEntries(declaration, data, values).map(({ entry, name, reading }) => ({
        entry,
        name,
        zone: reading,
        status: zoneStatus(reading, context),
    }));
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
