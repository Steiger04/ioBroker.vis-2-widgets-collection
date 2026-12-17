/**
 * The name of the device a bound data point belongs to, read from its objects at runtime (stage-3
 * spec „Gerätestatus (Typ)“: the Kartenkopf names the device without a Bezeichnung; „Servicemeldungen
 * (Typ)“: a listed device without a Bezeichnung is named by it before „Gerät n“).
 *
 * @module widgets/families/heating/shared/useDeviceName
 * @remarks
 * The device is the nearest object above the data point of type `device` — not its channel, whose
 * name a Homematic adapter writes as „Thermostat Bad:0“ — named from its `common.name` in the host
 * language (`deviceAbove`). The objects are read one by one, nearest first, up to the device; reading
 * writes nothing and enumerates nothing (guard rail „Neutraler Kern“). Without a device above, or
 * while the objects are read, there is no name. One data point ({@link useDeviceName}) or the main
 * data points of a list ({@link useDeviceNames}).
 */
import { useEffect, useState } from 'react';

import { ancestorsOf, deviceAbove } from '@/widgets/families/shared/objectName';

import type { Connection } from '@iobroker/gui-components';

/**
 * Reads the name of the device above a data point.
 *
 * @param socket - The object access.
 * @param id - The bound data point; none while unbound.
 * @returns The device's name, nearest device first; `undefined` without one.
 */
export async function deviceNameAsync(socket: Pick<Connection, 'getObject'>, id: string): Promise<string | undefined> {
    const read: Record<string, ioBroker.Object | null | undefined> = {};
    for (const ancestor of ancestorsOf(id)) {
        try {
            read[ancestor] = await socket.getObject(ancestor);
        } catch {
            return undefined;
        }
        const device = deviceAbove(id, one => read[one]);
        if (device) {
            return device.name || undefined;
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

/** No names yet. */
const NO_NAMES: ReadonlyMap<string, string> = new Map();

/**
 * The device names of several bound data points — the devices of a list —, read once per set of ids.
 *
 * @param socket - The object access.
 * @param ids - The data points; unbound ones `undefined`.
 * @returns The device name per id that has one; empty until the names are first read. Until a
 *   changed set of ids is read, the names read before stay, so a name does not flicker to its default.
 */
export function useDeviceNames(
    socket: Pick<Connection, 'getObject'>,
    ids: readonly (string | undefined)[],
): ReadonlyMap<string, string> {
    const signature = [...new Set(ids.filter((id): id is string => !!id))].sort().join('\n');
    const [names, setNames] = useState<ReadonlyMap<string, string>>(NO_NAMES);
    useEffect(() => {
        if (!signature) {
            return undefined;
        }
        let current = true;
        void Promise.all(signature.split('\n').map(async id => [id, await deviceNameAsync(socket, id)] as const)).then(
            read => {
                if (current) {
                    setNames(new Map(read.filter((pair): pair is readonly [string, string] => !!pair[1])));
                }
            },
        );
        return () => {
            current = false;
        };
    }, [socket, signature]);
    return names;
}
