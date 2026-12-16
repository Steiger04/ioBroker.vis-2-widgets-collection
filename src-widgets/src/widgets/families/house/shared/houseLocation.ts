/**
 * Where the house stands: the location of the ioBroker system.
 *
 * @module widgets/families/house/shared/houseLocation
 * @remarks
 * Read over the host's connection, which has the system settings already, so the widgets, the window and the
 * attribute panel (whose context holds no settings) read the same. Nothing is guessed, and no service is asked.
 */
import { useEffect, useState } from 'react';

import { geoPointOf } from '@/widgets/families/shared/geoPoint';
import type { Reported } from '@/widgets/families/shared/missing';
import type { GeoPoint } from '@/widgets/families/shared/sun';

import type { Connection } from '@iobroker/gui-components';

/** The part of the host's connection the location is read over. */
export type LocationConnection = Pick<Connection, 'getSystemConfig'>;

/**
 * The location of the house.
 *
 * @param connection - The host's connection.
 * @returns The location; `undefined` while it is read, `null` without one.
 */
export function useHouseLocation(connection: LocationConnection): Reported<GeoPoint> {
    const [location, setLocation] = useState<Reported<GeoPoint>>();
    useEffect(() => {
        let active = true;
        const take = (found: GeoPoint | null): void => {
            if (active) {
                setLocation(found);
            }
        };
        connection.getSystemConfig().then(
            config => take(geoPointOf(config?.common?.latitude, config?.common?.longitude) ?? null),
            () => take(null),
        );
        return () => {
            active = false;
        };
    }, [connection]);
    return location;
}
