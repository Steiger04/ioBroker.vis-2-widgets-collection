/**
 * Following the data points of the house from a component.
 *
 * @module widgets/families/house/shared/useAnswers
 * @remarks
 * Devices report the same again and again. The component is drawn anew only when an answer says something else; the
 * operator hears every one, because the same report again may be what it waits for.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

import {
    isSameAnswer,
    NO_ANSWERS,
    watchDevices,
    type DeviceAnswers,
    type DeviceWatch,
    type HouseConnection,
} from './houseWatch';

/** Who hears every answer at once, and may need them a little longer than the widget. */
export interface HearsAnswers {
    readonly takeAnswers: (answers: DeviceAnswers) => void;
    /** Ends with the widget; `last` is called once no answer is needed any more. */
    readonly end: (last: () => void) => void;
}

/**
 * Follows data points as long as the component is there.
 *
 * @param connection - The host's connection.
 * @param oids - The data points; empty and missing ones are left out.
 * @param operator - Who operates them: hears every answer at once, and may need them a little longer than the widget.
 * @param aside - The data points that hold nothing else up.
 * @param told - The data points where a command given once more is a new one, though its value is the same.
 * @returns What they have answered so far; the same object as long as nothing has changed.
 */
export function useAnswers(
    connection: HouseConnection,
    oids: readonly (string | undefined)[],
    operator?: RefObject<HearsAnswers | null>,
    aside: readonly string[] = [],
    told: readonly string[] = [],
): DeviceAnswers {
    const [answers, setAnswers] = useState(NO_ANSWERS);
    const watch = useRef<DeviceWatch | null>(null);
    // A change that names the same data points follows them on.
    const ids = JSON.stringify([[...new Set(oids.filter(Boolean))], aside, told]);
    const toldAt = useRef<readonly string[]>([]);

    useEffect(() => {
        const operates = operator?.current;
        let shown: DeviceAnswers | undefined;
        const started = watchDevices(connection, next => {
            operates?.takeAnswers(next);
            if (!shown || !isSameAnswer(shown, next, toldAt.current)) {
                shown = next;
                setAnswers(next);
            }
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
    useEffect(() => {
        const [all, apart, commands] = JSON.parse(ids) as [string[], string[], string[]];
        toldAt.current = commands;
        watch.current?.follow(all, apart);
    }, [connection, ids]);

    return answers;
}
