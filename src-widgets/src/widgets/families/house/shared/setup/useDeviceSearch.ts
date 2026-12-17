/**
 * The search for devices while „Haus einrichten“ is open: started by the user, its finds, and what is ticked.
 *
 * @module widgets/families/house/shared/setup/useDeviceSearch
 * @remarks
 * The search with the Type-Detector is loaded when the first one starts. Nothing found reaches the working copy
 * before the user takes it over; until then it is in {@link FindsView.list} alone, for the preview.
 */
import { useMemo, useRef, useState } from 'react';

import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import { KIND_LOOKS } from '../kindLooks';
import {
    findsView,
    firstChoice,
    inListOrder,
    isGarden,
    type DeviceFind,
    type FindsChoice,
    type FindsView,
    type SearchResult,
} from './deviceFinds';
import { newId } from './houseDraft';
import { readNames, readSearchObjects, type SearchConnection } from './searchObjects';

/** How far a search is. */
type Search =
    | { readonly kind: 'searching' }
    | { readonly kind: 'failed' }
    | { readonly kind: 'done'; readonly result: SearchResult; readonly ids: ReadonlyMap<DeviceFind, string> };

/** The finds with the names that stand in values, and by their Geräteart where ioBroker has none for them. */
async function named(result: SearchResult, connection: SearchConnection): Promise<SearchResult> {
    const at = (find: DeviceFind): string | undefined => (isGarden(find) ? find.nameAt : undefined);
    const names = await readNames(
        connection,
        result.finds.flatMap(find => at(find) ?? []),
    );
    const nameOf = (find: DeviceFind): string =>
        names.get(at(find) ?? '') ?? (find.name || translate(KIND_LOOKS[find.kind].label));
    return { ...result, finds: result.finds.map(find => ({ ...find, name: nameOf(find) })).sort(inListOrder) };
}

/** The search of the window. */
export interface DeviceSearch {
    /** How far it is; `undefined` while nobody searches. */
    readonly progress: Search['kind'] | undefined;
    /** The finds, once it is done. */
    readonly view: FindsView | undefined;
    /** Whether the user has changed what is ticked or given a room. */
    readonly touched: boolean;
    readonly start: () => void;
    /** Ends it: the finds are gone, and what was ticked with them. */
    readonly close: () => void;
    /** Ticks finds or takes the tick away. */
    readonly tick: (finds: readonly DeviceFind[], ticked: boolean) => void;
    /** Gives a find without a room one, and with it the tick; `''` takes both away. */
    readonly house: (find: DeviceFind, room: string) => void;
}

/**
 * Runs the search of the window.
 *
 * @param connection - The host's connection.
 * @param list - The working copy.
 * @returns The search.
 */
export function useDeviceSearch(connection: SearchConnection, list: DeviceList): DeviceSearch {
    const [search, setSearch] = useState<Search>();
    const [changed, setChanged] = useState<FindsChoice>();
    /** The search whose answer counts: one that was left or started anew is over. */
    const current = useRef<object>(undefined);

    const result = search?.kind === 'done' ? search.result : undefined;
    const choice = useMemo(() => changed ?? (result && firstChoice(result, list)), [changed, result, list]);
    const view = useMemo(
        () =>
            search?.kind === 'done' && choice
                ? findsView(search.result, choice, list, find => search.ids.get(find) ?? '')
                : undefined,
        [search, choice, list],
    );

    const start = async (): Promise<void> => {
        const token = {};
        current.current = token;
        setChanged(undefined);
        setSearch({ kind: 'searching' });
        let outcome: Search;
        try {
            const [{ searchDevices }, objects] = await Promise.all([
                import('./deviceSearch'),
                readSearchObjects(connection),
            ]);
            const found = await named(searchDevices(objects), connection);
            outcome = { kind: 'done', result: found, ids: new Map(found.finds.map(find => [find, newId()])) };
        } catch {
            outcome = { kind: 'failed' };
        }
        if (current.current === token) {
            setSearch(outcome);
        }
    };

    return {
        progress: search?.kind,
        view,
        touched: changed !== undefined,
        start: () => void start(),
        close: () => {
            current.current = undefined;
            setSearch(undefined);
            setChanged(undefined);
        },
        tick: (finds, ticked) => {
            if (choice) {
                const next = new Set(choice.ticked);
                finds.forEach(({ oid }) => (ticked ? next.add(oid) : next.delete(oid)));
                setChanged({ ...choice, ticked: next });
            }
        },
        house: ({ oid }, room) => {
            if (choice) {
                const next = new Set(choice.ticked);
                const { [oid]: _before, ...rooms } = choice.rooms;
                if (room) {
                    next.add(oid);
                } else {
                    next.delete(oid);
                }
                setChanged({ ticked: next, rooms: room ? { ...rooms, [oid]: room } : rooms });
            }
        },
    };
}
