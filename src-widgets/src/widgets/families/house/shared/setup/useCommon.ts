/**
 * What the object of a data point says of it, for „Haus einrichten“.
 *
 * @module widgets/families/house/shared/setup/useCommon
 */
import { useEffect, useState } from 'react';
import type { Connection } from '@iobroker/gui-components';

/**
 * Reads the object of a data point.
 *
 * @param connection - The host's connection.
 * @param oid - The id of the data point; none is read for an empty one.
 * @returns Its `common`; `null` without one, `undefined` while it is read.
 */
export function useCommon(connection: Connection, oid: string): ioBroker.StateCommon | null | undefined {
    const [read, setRead] = useState<{ oid: string; common: ioBroker.StateCommon | null }>();
    useEffect(() => {
        let active = true;
        const take = (common: ioBroker.StateCommon | null): void => {
            if (active) {
                setRead({ oid, common });
            }
        };
        if (oid) {
            connection.getObject(oid).then(
                object => take((object?.common as ioBroker.StateCommon | undefined) ?? null),
                () => take(null),
            );
        }
        return () => {
            active = false;
        };
    }, [connection, oid]);
    return read?.oid === oid ? read.common : undefined;
}
