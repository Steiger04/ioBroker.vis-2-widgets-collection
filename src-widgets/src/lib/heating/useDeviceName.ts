/**
 * The name of the device a bound data point belongs to, read from its objects at runtime (stage-3
 * spec „Gerätestatus (Typ)“: the Kartenkopf names the device without a Bezeichnung).
 *
 * @module lib/heating/useDeviceName
 * @remarks
 * The device is the nearest object above the data point of type `device` — not its channel, whose
 * name a Homematic adapter writes as „Thermostat Bad:0“ — named from its `common.name` in the host
 * language (`textOf`). The objects are read one by one, nearest first, up to the device; reading
 * writes nothing and enumerates nothing (guard rail „Neutraler Kern“). Without a device above, or
 * while the objects are read, there is no name.
 */
import { useEffect, useState } from 'react';

import { ancestorsOf } from './centralServiceMessages';
import { textOf } from './objectName';

import type { Connection } from '@iobroker/gui-components';

/**
 * Reads the name of the device above a data point.
 *
 * @param socket - The object access.
 * @param id - The bound data point; none while unbound.
 * @returns The device's name, nearest device first; `undefined` without one.
 */
export async function deviceNameAsync(socket: Pick<Connection, 'getObject'>, id: string): Promise<string | undefined> {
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
 * The name of the device above a data point, read again whenever the data point changes.
 *
 * @param socket - The object access.
 * @param id - The bound data point; none while unbound.
 * @returns The device's name; `undefined` while unbound, while reading and without a device.
 */
export function useDeviceName(socket: Pick<Connection, 'getObject'>, id: string | undefined): string | undefined {
    const [read, setRead] = useState<{ id: string; name: string | undefined } | undefined>(undefined);
    useEffect(() => {
        if (id === undefined) {
            return undefined;
        }
        let current = true;
        void deviceNameAsync(socket, id).then(name => {
            if (current) {
                setRead({ id, name });
            }
        });
        return () => {
            current = false;
        };
    }, [socket, id]);
    return read && read.id === id ? read.name : undefined;
}
