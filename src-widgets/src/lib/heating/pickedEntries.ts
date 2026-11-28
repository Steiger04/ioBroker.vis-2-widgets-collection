/**
 * A multi-pick of the list editor as one patch: every picked id of the main Bedeutung becomes a new
 * entry at the end of the list, prefilled like a pick by hand (ADR-0121 Nachtrag 2026-11-28,
 * ADR-0119 prefill on pick).
 *
 * @module lib/heating/pickedEntries
 * @remarks
 * Per id: the add of the numbered list (`numberedListPatch`, it clears what a former entry left
 * under the new number, so the prefill sees empty fields) and the prefill computation of the main
 * pick (`mainPickPatchAsync`) for that entry number. An entry's prefill writes only that entry's
 * keys, so the patches merge into one, the counter included; the existing entries and the valves
 * stay untouched. The candidates a prefill left open are returned, not recorded: the caller records
 * them per entry once it writes the patch.
 */
import { assignStateRowPatch } from '../stateRows';
import { mainPickPatchAsync } from './mainPickPrefill';
import { meaningKeys } from './meaningCatalog';
import { numberedListCountOf, numberedListPatch } from './numberedList';

import type { MeaningSubset } from './meaningCatalog';
import type { NumberedList } from './numberedList';
import type { OpenCandidates } from './prefillCandidates';
import type { Connection } from '@iobroker/gui-components';
import type { WidgetData } from '@iobroker/types-vis-2';

/** What one new entry's prefill left open, keyed as `recordOpenCandidates` takes it. */
export interface PickedEntryCandidates {
    /** The entry's main field (`soll4`). */
    readonly mainField: string;
    /** The id picked into it. */
    readonly mainId: string;
    /** The open Bedeutungen with their candidates. */
    readonly open: OpenCandidates;
}

/** The result of a multi-pick. */
export interface PickedEntries {
    /** The one vis-2 patch: the counter and every key of the new entries. */
    readonly patch: WidgetData;
    /** The number of the first new entry. */
    readonly first: number;
    /** Per new entry whose device was read: what its prefill left open. */
    readonly candidates: readonly PickedEntryCandidates[];
}

/**
 * The patch of a multi-pick.
 *
 * @param socket - The object access of the prefill.
 * @param subset - The Bedeutungen of an entry; its main Bedeutung takes the picked ids.
 * @param list - The numbered list of the entries.
 * @param data - The widget data; read only.
 * @param ids - The picked ids, in the order the entries get (natural id order).
 * @returns The patch and the open candidates; `null` without ids or without room: at the list's
 *   limit the ids beyond it are left out.
 */
export const pickedEntriesAsync = async (
    socket: Connection,
    subset: MeaningSubset,
    list: NumberedList,
    data: WidgetData,
    ids: readonly string[],
): Promise<PickedEntries | null> => {
    const first = numberedListCountOf(list, data) + 1;
    // The adds first: each new number cleared of what a former entry left there.
    const cleared: WidgetData = { ...data };
    const patch: WidgetData = {};
    const entries: { entry: number; id: string }[] = [];
    for (const id of ids) {
        const add = numberedListPatch(list, cleared, { kind: 'add' });
        if (!add) {
            break;
        }
        assignStateRowPatch(cleared, add);
        Object.assign(patch, add);
        entries.push({ entry: numberedListCountOf(list, cleared), id });
    }
    if (entries.length === 0) {
        return null;
    }
    // Each prefill writes only its entry's keys: they run side by side on the same cleared data.
    const picks = await Promise.all(
        entries.map(({ entry, id }) => mainPickPatchAsync(socket, subset, cleared, id, entry)),
    );
    const candidates: PickedEntryCandidates[] = [];
    picks.forEach((pick, i) => {
        Object.assign(patch, pick.patch);
        if (pick.open) {
            const { entry, id } = entries[i];
            candidates.push({ mainField: meaningKeys(subset.main, entry).field, mainId: id, open: pick.open });
        }
    });
    return { patch, first, candidates };
};
