/**
 * Following the data points of the house from a component.
 *
 * @module widgets/families/house/shared/useAnswers
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

import type { HouseOperator } from './houseOperator';
import { watchDevices, type DeviceAnswers, type DeviceWatch, type HouseConnection } from './houseWatch';

/** Nothing has answered yet. */
const NO_ANSWERS: DeviceAnswers = { reports: {}, current: true };

/**
 * Follows data points as long as the component is there.
 *
 * @param connection - The host's connection.
 * @param oids - The data points; empty and missing ones are left out.
 * @param operator - Who operates them: hears every answer at once, and may need them a little longer than the widget.
 * @returns What they have answered so far.
 */
export function useAnswers(
    connection: HouseConnection,
    oids: readonly (string | undefined)[],
    operator?: RefObject<HouseOperator | null>,
): DeviceAnswers {
    const [answers, setAnswers] = useState(NO_ANSWERS);
    const watch = useRef<DeviceWatch | null>(null);
    // A change that names the same data points follows them on.
    const ids = JSON.stringify([...new Set(oids.filter(Boolean))]);

    useEffect(() => {
        const operates = operator?.current;
        const started = watchDevices(connection, next => {
            operates?.takeAnswers(next);
            setAnswers(next);
        });
        watch.current = started;
        return () => {
            watch.current = null;
            if (operates) {
                operates.end(started.stop);
            } else {
                started.stop();
            }
        };
    }, [connection, operator]);
    useEffect(() => watch.current?.follow(JSON.parse(ids) as string[]), [connection, ids]);

    return answers;
}
