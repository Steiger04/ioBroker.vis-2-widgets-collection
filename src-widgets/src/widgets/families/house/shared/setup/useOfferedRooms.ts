/**
 * The rooms ioBroker has, offered in „Haus einrichten“. Read once, never written.
 *
 * @module widgets/families/house/shared/setup/useOfferedRooms
 */
import { useEffect, useState } from 'react';
import type { Connection } from '@iobroker/gui-components';

import { textOf } from '@/widgets/families/shared/objectName';
import type { OfferedRoom } from './houseDraft';

/** The rooms of ioBroker, `failed` where they could not be read, `undefined` while they are read. */
export type OfferedRooms = readonly OfferedRoom[] | 'failed' | undefined;

/**
 * Reads the rooms of ioBroker.
 *
 * @param connection - The host's connection.
 * @returns The rooms by name.
 */
export function useOfferedRooms(connection: Connection): OfferedRooms {
    const [rooms, setRooms] = useState<OfferedRooms>();

    useEffect(() => {
        let active = true;
        connection.getEnums('rooms').then(
            enums => {
                if (active) {
                    setRooms(
                        Object.entries(enums)
                            .map(([id, object]) => ({
                                id,
                                name: textOf(object.common.name) || id.slice(id.lastIndexOf('.') + 1),
                            }))
                            .sort((a, b) => a.name.localeCompare(b.name)),
                    );
                }
            },
            () => active && setRooms('failed'),
        );
        return () => {
            active = false;
        };
    }, [connection]);

    return rooms;
}
