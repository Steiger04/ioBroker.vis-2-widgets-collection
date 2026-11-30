/**
 * The object view of a faked socket: `getObjectViewSystem(type, start, end)` over a fixed object
 * database, as the host's socket answers it.
 *
 * @module lib/testing/objectView
 * @remarks
 * The socket asks the server for the view `system/<type>` between `startkey` and `endkey`; the
 * server compares ids as strings, so a range `prefix` … `prefix\u9999` holds every id that starts
 * with the prefix. Missing bounds are `''` and `'\u9999'`, as in the socket client. Nothing here
 * reacts to a write: the database is what the test hands in.
 */

/** The signature of `Connection.getObjectViewSystem` the fake answers. */
export type ObjectViewSystem = (
    type: ioBroker.ObjectType,
    start?: string,
    end?: string,
) => Promise<Record<string, ioBroker.Object>>;

/**
 * The object view over `objects`.
 *
 * @param objects - The object database, keyed by id.
 * @returns A `getObjectViewSystem` that answers with every object of the type whose id lies in the range.
 */
export function objectViewOver(objects: Readonly<Record<string, ioBroker.Object>>): ObjectViewSystem {
    return (type, start = '', end = '\u9999') =>
        Promise.resolve(
            Object.fromEntries(
                Object.entries(objects).filter(([id, object]) => object.type === type && id >= start && id <= end),
            ),
        );
}
