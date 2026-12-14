/**
 * The candidates the prefill left open: an editor-session store, never widget data (ADR-0119
 * Nachtrag „Spec Stufe 1 schreiben“: the field names of the spec are final).
 *
 * @module widgets/families/heating/shared/prefillCandidates
 * @remarks
 * The main pick (`widgets/families/heating/shared/mainPickPrefill`) records, per main Bedeutung and picked id, the
 * Bedeutungen it left empty because several data points fit, with their candidates. The records
 * belong to the picked device, not to an entry number (ADR-0121 Nachtrag 2026-11-29, K4): the key
 * is the unnumbered main Bedeutung (`soll`) and the id, the entry number only comes in when reading
 * ({@link stillOpenCandidatesOf} reads the id at the entry's main field). So every renumbering of
 * the list keeps them — an edit of the list editor as well as a vis-2 undo — and two entries with
 * the same device read the same record, each filtered by its own empty fields. Keyed by the picked
 * id, not by the widget: vis-2 hands a field's `onChange` no widget id
 * (`Attributes/Widget/WidgetField.tsx` `applyValue`). The next pick of the same id replaces the
 * record; nothing survives a reload of the editor.
 */
import { meaningKeys } from './meaningCatalog';
import { boundIdOf } from './zoneReading';

import type { MeaningField } from './meaningCatalog';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The open Bedeutungen of one pick with their candidates' ids. */
export type OpenCandidates = Readonly<Partial<Record<MeaningField, readonly string[]>>>;

/** The records, keyed by main Bedeutung and picked id. */
const records = new Map<string, OpenCandidates>();

/** Who wants to hear of a new record (the mounted InfoBoxes). */
const listeners = new Set<() => void>();

const keyOf = (main: MeaningField, mainId: string): string => `${main}\n${mainId}`;

/**
 * Records what a main pick left open; a pick without open Bedeutungen removes the record.
 *
 * @param main - The main Bedeutung, unnumbered (`soll`).
 * @param mainId - The picked id.
 * @param open - The open Bedeutungen with their candidates.
 */
export function recordOpenCandidates(main: MeaningField, mainId: string, open: OpenCandidates): void {
    if (Object.keys(open).length > 0) {
        records.set(keyOf(main, mainId), open);
    } else {
        records.delete(keyOf(main, mainId));
    }
    listeners.forEach(listener => listener());
}

/**
 * What the last pick of the device at the main field of `entry` left open.
 *
 * @param data - The widget data.
 * @param main - The main Bedeutung.
 * @param entry - The entry number of a list entry (ADR-0121); none for a single-room type.
 * @returns The record as stored (a stable reference); none without an id or a record.
 */
export function openCandidatesOf(data: WidgetData, main: MeaningField, entry?: number): OpenCandidates | undefined {
    const mainId = boundIdOf(data, meaningKeys(main, entry).field);
    return mainId === undefined ? undefined : records.get(keyOf(main, mainId));
}

/**
 * The open Bedeutungen of `entry` that are still empty there, with their candidates.
 *
 * @param data - The widget data.
 * @param main - The main Bedeutung.
 * @param entry - The entry number of a list entry; none for a single-room type.
 * @returns The Bedeutungen in recorded order; none when nothing is open.
 */
export function stillOpenCandidatesOf(
    data: WidgetData,
    main: MeaningField,
    entry?: number,
): [MeaningField, readonly string[]][] {
    const open = openCandidatesOf(data, main, entry) ?? {};
    return (Object.entries(open) as [MeaningField, readonly string[]][]).filter(
        ([meaning]) => boundIdOf(data, meaningKeys(meaning, entry).field) === undefined,
    );
}

/**
 * Subscribes to new records (`useSyncExternalStore`).
 *
 * @param listener - Called after every record.
 * @returns The unsubscribe.
 */
export function subscribeOpenCandidates(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** Forgets every record — for tests (the editor keeps them until the page reloads). */
export const resetOpenCandidates = (): void => records.clear();
