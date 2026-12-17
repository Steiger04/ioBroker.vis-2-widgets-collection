/**
 * Invented objects of ioBroker, as the Gerätesuche reads them.
 *
 * @module testing/houseObjects
 */
/** What an object says of a state. */
export type Common = Partial<ioBroker.StateCommon>;
/** Objects by id. */
export type Objects = Record<string, ioBroker.Object>;

/** One object. */
const object = (id: string, type: string, common: object, native: object = {}): Objects => ({
    [id]: { _id: id, type, common: { name: '', ...common }, native } as unknown as ioBroker.Object,
});
/** Something that holds states, with them: each `[role, type, more]` by the last part of its id. */
export const holder = (
    id: string,
    type: 'channel' | 'device' | 'folder',
    name: string,
    states: Record<string, readonly [role: string, type: ioBroker.CommonType, more?: Common]> = {},
    native: object = {},
    common: object = {},
): Objects => ({
    ...object(id, type, { name, ...common }, native),
    ...Object.assign(
        {},
        ...Object.entries(states).map(([last, [role, valueType, more]]) =>
            object(`${id}.${last}`, 'state', {
                name: `${name} ${last}`,
                role,
                type: valueType,
                read: true,
                write: false,
                ...more,
            }),
        ),
    ),
});
/** A room of ioBroker with what stands in it. */
export const room = (last: string, name: ioBroker.StringOrTranslated, ...members: string[]): Objects =>
    object(`enum.rooms.${last}`, 'enum', { name, members });
/** A function of ioBroker with what belongs to it. */
export const inFunction = (last: string, name: ioBroker.StringOrTranslated, ...members: string[]): Objects =>
    object(`enum.functions.${last}`, 'enum', { name, members });
