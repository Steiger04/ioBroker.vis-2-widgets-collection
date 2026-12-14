/**
 * Reads the objects of the id fields that hold an id without its object, and the widget data with
 * their picks and the palette's defaults read in (core/fields/pickedWidgetData, core/util/fieldDefaults,
 * KI-Integration).
 *
 * @module core/fields/usePickedWidgetData
 * @remarks
 * Each object is read once per id field and id through the widget's socket, the way the editor pick
 * reads it ({@link loadPickedObjectAsync}), with its channel for a field with its own pick
 * derivation; a missing object, a type the field does not take and a socket error read as no usable
 * object (a missing or unreadable channel as none: the derivation reads it as missing). A result
 * stays with its field and id, so a changed id neither loses nor mixes up a read still running.
 * A class that builds id fields from its data (`dataPickFieldsOf`, a list type's numbered fields up
 * to its counter) reads them besides its declared ones; they count by their names, so the same
 * names in new data — the host hands out new, content-equal data on an editor move — keep the
 * reading, and a grown counter reads only the new fields.
 * Nothing is written: no widget data, no state. Data whose id fields all carry their own object,
 * none with its own derivation leaving a key unset, reads no object; with no unset key that has a
 * default it comes back unchanged.
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import { loadPickedObjectAsync, type PickedObject } from './commonObjectFields';
import { NO_FIELD_DEFAULTS } from '@/core/util/fieldDefaults';
import {
    awaitedObjectsOf,
    pickedWidgetData,
    type AwaitedObject,
    type OidPickField,
    type WidgetDataReading,
} from './pickedWidgetData';

import type { Connection } from '@iobroker/gui-components';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The key of a read: the id field and the id it holds. */
const readKey = ({ field, id }: AwaitedObject): string => `${field.name}\n${id}`;

const NO_FIELDS: readonly OidPickField[] = [];

/**
 * The widget data with the picks of its awaited objects and the palette's defaults read in.
 *
 * @param data - The widget data as the widget reads it.
 * @param reading - The widget's id fields with the shared pick and its field defaults; none: the
 *   data as it is.
 * @param socket - The widget's connection.
 * @returns `data` itself while nothing is read in: no awaited object loaded and no unset key with
 *   a default.
 */
export default function usePickedWidgetData<T extends object>(
    data: T,
    reading: WidgetDataReading | undefined,
    socket: Connection,
): T {
    const declared = reading?.oidPickFields ?? NO_FIELDS;
    const fromData = reading?.dataPickFieldsOf;
    const defaults = reading?.defaults ?? NO_FIELD_DEFAULTS;
    const [loaded, setLoaded] = useState<ReadonlyMap<string, PickedObject | null>>(() => new Map());
    const running = useRef(new Set<string>());

    // The fields built from the data, keyed by their names: a field's name stands for its reading.
    const built = useMemo(() => fromData?.(data as WidgetData) ?? NO_FIELDS, [fromData, data]);
    const builtKey = built.map(field => field.name).join('\n');
    const fields = useMemo(
        () => (built.length ? [...declared, ...built] : declared),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [declared, builtKey],
    );

    const awaited = useMemo(() => awaitedObjectsOf(data as WidgetData, fields), [data, fields]);

    useEffect(() => {
        for (const awaitedObject of awaited) {
            const key = readKey(awaitedObject);
            if (loaded.has(key) || running.current.has(key)) {
                continue;
            }
            running.current.add(key);
            loadPickedObjectAsync(socket, awaitedObject.id, awaitedObject.field.allowedTypes, awaitedObject.field)
                // A socket error is no usable object, as for the editor pick (ADR-0111 Nr. 1).
                .catch(() => undefined)
                .then(picked => {
                    running.current.delete(key);
                    setLoaded(previous => new Map(previous).set(key, picked ?? null));
                })
                .catch(() => undefined);
        }
    }, [awaited, loaded, socket]);

    return useMemo(
        () => pickedWidgetData(data as WidgetData, awaited, item => loaded.get(readKey(item)), defaults) as T,
        [data, awaited, loaded, defaults],
    );
}
