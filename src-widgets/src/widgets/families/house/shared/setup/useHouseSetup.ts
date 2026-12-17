/**
 * The session of „Haus einrichten“: the working copy of the device list, what is stored, and storing it.
 *
 * @module widgets/families/house/shared/setup/useHouseSetup
 * @remarks
 * The window follows the stored list while it is open. What somebody else stores meanwhile is taken over while the
 * working copy is unchanged; else the two stand against each other until the user chooses (`conflict`). Nothing is
 * written before {@link HouseSetup.apply}, and then one value ({@link storeDeviceList}).
 *
 * The working copy holds what the user did. The rooms that find their Platz by their name are placed on top of it
 * (`placement`), as soon as something is changed: an untouched list is shown as it is stored.
 */
import { useEffect, useMemo, useState } from 'react';
import type { Connection } from '@iobroker/gui-components';

import useEditorHistory, { type EditorHistory } from '@/core/util/useEditorHistory';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import type { DeviceList } from '../deviceList';
import { sameContent, storeDeviceList, type StoreFailure } from '../deviceListWriter';
import { followDeviceList, type StoredDeviceList } from '../houseWatch';
import { EMPTY_HOUSE } from './houseDraft';
import { withPlacesByName } from './placement';

/** Changes the working copy; the same key in quick succession makes one step to undo. */
export type EditHouse = (change: (list: DeviceList) => DeviceList, coalesceKey?: string) => void;

/** The session. */
export interface HouseSetup {
    /** What is stored, as the working copy is based on it; `undefined` while it has not been read. */
    readonly basis: StoredDeviceList | undefined;
    /** The working copy with the rooms placed by name: what is shown, and what {@link apply} stores. */
    readonly list: DeviceList;
    /** The working copy with its steps. */
    readonly history: EditorHistory<DeviceList>;
    /** Whether the working copy differs from what is stored. */
    readonly changed: boolean;
    /** Whether the stored list comes from a newer version of the adapter: it is never written over. */
    readonly newer: boolean;
    /** Whether somebody else stored another list since the working copy was begun. */
    readonly conflict: boolean;
    readonly storing: boolean;
    /** Why the last try to store failed. */
    readonly failure: StoreFailure | undefined;
    readonly edit: EditHouse;
    /** Goes back to what is stored, as one step that can be undone. */
    readonly reset: () => void;
    /** Takes over what somebody else stored; the working copy is lost. */
    readonly reload: () => void;
    /**
     * Stores the working copy, over what somebody else stored where the user chose that.
     *
     * @returns Whether it is stored.
     */
    readonly apply: () => Promise<boolean>;
}

/** The list the working copy starts from. */
const listOf = (stored: StoredDeviceList | undefined): DeviceList =>
    stored?.kind === 'list' ? stored.list : EMPTY_HOUSE;

const isNewer = (stored: StoredDeviceList | undefined): boolean => stored?.kind === 'list' && stored.newer;

/**
 * Runs the session of the window while it is open.
 *
 * @param connection - The host's connection.
 * @returns The session.
 */
export function useHouseSetup(connection: Connection): HouseSetup {
    const history = useEditorHistory(EMPTY_HOUSE);
    const { present, set, rebase } = history;
    const [basis, setBasis] = useState<StoredDeviceList>();
    const [latest, setLatest] = useState<StoredDeviceList>();
    const [storing, setStoring] = useState(false);
    const [failure, setFailure] = useState<StoreFailure>();

    useEffect(
        () =>
            followDeviceList(connection, stored =>
                // A read that fails later says nothing of the list: what was read last stands.
                setLatest(before => (stored.kind === 'failed' && before ? before : stored)),
            ),
        [connection],
    );

    const changed = !sameContent(present, listOf(basis));
    const list = useMemo(() => (changed ? withPlacesByName(present, hostLanguage()) : present), [changed, present]);
    if (latest !== basis) {
        if (!basis || basis.kind === 'failed' || !changed) {
            setBasis(latest);
            rebase(listOf(latest));
        } else if (sameContent(latest, basis) || sameContent(list, listOf(latest))) {
            // Read again, or the very list of the working copy: nothing to choose.
            setBasis(latest);
        }
    }

    const takeOver = (stored: StoredDeviceList | undefined): void => {
        setBasis(stored);
        rebase(listOf(stored));
        setFailure(undefined);
    };

    return {
        basis,
        list,
        history,
        changed,
        newer: isNewer(latest),
        conflict: latest !== basis,
        storing,
        failure: changed ? failure : undefined,
        edit: set,
        reset: () => set(listOf(basis)),
        reload: () => takeOver(latest),
        apply: async () => {
            if (!latest || latest.kind === 'failed') {
                return false;
            }
            setStoring(true);
            setFailure(undefined);
            const outcome = await storeDeviceList(connection, list, latest);
            setStoring(false);
            if (outcome.kind === 'failed') {
                setFailure(outcome.reason);
            } else if (outcome.kind === 'kept') {
                setLatest(outcome.stored);
            }
            return outcome.kind === 'stored';
        },
    };
}
