/**
 * Prefill of a valve's companion on the valve's pick: its Ventilzustand from the valve's own channel
 * (ADR-0119 Nachtrag 2026-11-29, „Prefill on pick only“).
 *
 * @module widgets/families/heating/shared/companionPrefill
 * @remarks
 * Reads the states of the channel the picked valve sits in and binds the one data point the
 * companion's recognition takes (`recogniseValveState`: the hint table by data point name and
 * channel type) — only into an empty field, and only when exactly one candidate is found. The
 * bound field runs its own pick (`applyObjectPick` with its pick options), so it stores its object
 * and the Wertezuordnung its derivation takes, as a pick by hand would. A socket error, a loose
 * state or no candidate leave the field empty. Nothing of this runs at runtime: the read seam
 * derives only what the pick of the companion itself stores.
 */
import {
    applyObjectPick,
    loadObjectOrNoneAsync,
    loadPickedObjectAsync,
    parentIdOf,
} from '@/core/fields/commonObjectFields';
import { boundIdOf } from './zoneReading';

import type { AllowedType } from '@/core/state/allowedOidTypes';
import type { PickDerivation } from '@/core/fields/commonObjectFields';
import type { Connection } from '@iobroker/gui-components';
import type { WidgetData } from '@iobroker/types-vis-2';

/** A companion of a picked valve: where it is stored and how it is found and picked. */
export interface ValveCompanion {
    /** The data key of the companion's id (`ventilZustand{m}`). */
    readonly field: string;
    /** The value types its id field allows. */
    readonly allowedTypes: readonly AllowedType[];
    /** Its own pick options: a Hilfs-ID with its derivation. */
    readonly options: { readonly inventRange: false; readonly pickDerivation: PickDerivation };
    /** Whether a state in the valve's channel is the companion. */
    readonly recognises: (object: ioBroker.Object, channel: ioBroker.Object) => boolean;
}

/** The states directly in `channelId`; a socket error reads as none. */
const statesInAsync = async (socket: Connection, channelId: string): Promise<ioBroker.Object[]> => {
    try {
        const below = (await socket.getObjectView(`${channelId}.`, `${channelId}.香`, 'state')) ?? {};
        return Object.values(below).filter(object => parentIdOf(object._id) === channelId);
    } catch {
        return [];
    }
};

/**
 * Binds a picked valve's companion into `data`, in place: only into an empty field, only for
 * exactly one candidate in the valve's channel.
 *
 * @param socket - The object access of the pick.
 * @param data - The widget data after the valve's own pick; changed in place.
 * @param valveId - The picked valve id; empty: nothing happens.
 * @param companion - The companion to bind.
 */
export const prefillValveCompanionAsync = async (
    socket: Connection,
    data: WidgetData,
    valveId: unknown,
    companion: ValveCompanion,
): Promise<void> => {
    if (typeof valveId !== 'string' || !valveId || boundIdOf(data, companion.field) !== undefined) {
        return;
    }
    const channelId = parentIdOf(valveId);
    const channel = await loadObjectOrNoneAsync(socket, channelId);
    if (!channel || (channel.type !== 'channel' && channel.type !== 'folder')) {
        return;
    }
    const candidates = (await statesInAsync(socket, channelId)).filter(state => companion.recognises(state, channel));
    if (candidates.length !== 1) {
        return;
    }
    const id = candidates[0]._id;
    try {
        const picked = await loadPickedObjectAsync(socket, id, companion.allowedTypes, companion.options);
        if (picked) {
            data[companion.field] = id;
            applyObjectPick(data, companion.field, picked, companion.options);
        }
    } catch {
        // A socket error on the object: the field stays empty.
    }
};
