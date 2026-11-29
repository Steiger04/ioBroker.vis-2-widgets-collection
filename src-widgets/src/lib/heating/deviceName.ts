/**
 * The name of the device a bound data point belongs to, from its object (ADR-0119: the device is the
 * binding unit): the Servicemeldungen name a device without a Bezeichnung by it, before „Gerät n“.
 *
 * @module lib/heating/deviceName
 * @remarks
 * The device of a data point is the nearest object above it of type `device` (not its channel, whose
 * name reads „Thermostat Bad:0“), named from its `common.name` in the host language
 * (`lib/heating/objectName`). It is read through the socket's `getObject`, nearest first, once per id
 * and widget mount — no enumeration; without a device object above it the data point has no device
 * name. Nothing is written.
 */
import { useEffect, useState } from 'react';

import { ancestorsOf, textOf } from './objectName';

import type { Connection } from '@iobroker/gui-components';

/** No names yet. */
const EMPTY: ReadonlyMap<string, string> = new Map();

/** What of the socket the device name reads. */
export type DeviceNameSocket = Pick<Connection, 'getObject'>;

/**
 * Reads the name of the device a data point belongs to.
 *
 * @param socket - The host's socket.
 * @param id - The data point's id.
 * @returns The device object's name; none without a device object above it, without a name or when
 *   the objects cannot be read.
 */
export async function deviceNameAsync(socket: DeviceNameSocket, id: string): Promise<string | undefined> {
    for (const ancestor of ancestorsOf(id)) {
        let object: ioBroker.Object | null | undefined;
        try {
            object = await socket.getObject(ancestor);
        } catch {
            return undefined;
        }
        if (object?.type === 'device') {
            return textOf(object.common.name) || undefined;
        }
    }
    return undefined;
}

/**
 * The device names of bound data points, read once per set of ids.
 *
 * @param socket - The host's socket.
 * @param ids - The data points' ids; unbound ones `undefined`.
 * @returns The device name per id that has one; empty until the names are first read.
 */
export function useDeviceNames(
    socket: DeviceNameSocket,
    ids: readonly (string | undefined)[],
): ReadonlyMap<string, string> {
    const bound = [...new Set(ids.filter((id): id is string => !!id))].sort();
    const signature = bound.join('\n');
    const [names, setNames] = useState<ReadonlyMap<string, string>>(EMPTY);

    useEffect(() => {
        if (!signature) {
            return undefined;
        }
        let active = true;
        const wanted = signature.split('\n');
        void Promise.all(wanted.map(async id => [id, await deviceNameAsync(socket, id)] as const)).then(read => {
            if (active) {
                setNames(new Map(read.filter((pair): pair is readonly [string, string] => !!pair[1])));
            }
        });
        return () => {
            active = false;
        };
    }, [socket, signature]);

    // Until a changed set of ids is read, the names read before stay: no flicker to „Gerät n“.
    return names;
}
