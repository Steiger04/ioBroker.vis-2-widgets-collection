/**
 * A stored Wertezuordnung (ADR-0120): its shape, reading it, its two directions (device → neutral,
 * neutral → device) and changing it. The neutral values are the caller's: each family names its own.
 *
 * @module widgets/families/heating/shared/valueMapping
 * @remarks
 * A plain object, not JSON text: per neutral value the list of device values in their own type
 * (first = write value, empty list = „nicht vorhanden“), plus `einheit` or `zeitformat` where the
 * shape takes one. A missing neutral key is „noch nicht zugeordnet“, a missing mapping stays
 * missing: nothing is derived while reading. The inner structure is checked here, at its parse site.
 */

/** One device value: what the data point reports or is written. */
export type DeviceValue = string | number | boolean;

/** The units of a duration. */
export const UNITS = ['s', 'min'] as const;

/** A unit of a duration. */
export type MappingUnit = (typeof UNITS)[number];

/** The named time formats; any other text is a pattern such as `YYYY_MM_DD HH:mm`. */
export const NAMED_TIME_FORMATS = ['timestamp', 'iso'] as const;

/** A named time format. */
export type NamedTimeFormat = (typeof NAMED_TIME_FORMATS)[number];

/** The additions a Wertezuordnung may carry: a duration's unit or a point in time's format. */
export type MappingAddition = 'einheit' | 'zeitformat';

/** The shape of a Wertezuordnung: what one data point may be mapped onto. */
export interface MappingShape<Key extends string> {
    /** The neutral values in panel order; each maps to a list of device values. */
    readonly keys: readonly Key[];
    /** The additions it may store — exactly one of them is stored where there are two. */
    readonly additions: readonly MappingAddition[];
    /**
     * The neutral value a boolean device value `true` reads as, unless „Wert umkehren“ is on (the
     * ioBroker convention: `true` is the active, the reported state); the other keys read `false`.
     * Only a shape with it shows a boolean data point as the switch „Wert umkehren“.
     */
    readonly trueKey?: Key;
    /**
     * What a pick stores when recognition finds no mapping for the picked data point: a convention
     * of what is mapped itself, no technology knowledge (a Fehlercode 0 is „keiner“). Recognition's
     * mapping, where it finds one, wins; a set mapping stays as on every pick.
     */
    readonly preset?: Readonly<Partial<Record<Key, readonly DeviceValue[]>>>;
}

/**
 * A stored Wertezuordnung, in its stored form: per neutral value its device values (first = write
 * value, empty = „nicht vorhanden“), plus the unit of a duration or the format of a point in time
 * (`timestamp`, `iso` or a pattern). No neutral value is called `einheit` or `zeitformat`.
 */
export type ValueMapping<Key extends string> = {
    readonly [key in Key]?: readonly DeviceValue[];
} & {
    readonly einheit?: MappingUnit;
    readonly zeitformat?: string;
};

/** Whether a value is a device value. */
const isDeviceValue = (value: unknown): value is DeviceValue =>
    typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean';

/**
 * Whether a mapping holds nothing: no neutral key, no addition. It then counts as none.
 *
 * @param mapping - The mapping.
 * @returns Whether it is empty.
 */
export const isEmptyMapping = (mapping: object): boolean => Object.keys(mapping).length === 0;

/**
 * Reads a stored Wertezuordnung as far as it fits its shape.
 *
 * @param stored - What is stored.
 * @param shape - The shape.
 * @returns The usable part (keys outside the shape and values that are no device value dropped);
 *   `undefined` for anything that is no object or holds nothing usable — there is then no mapping.
 */
export function readValueMapping<Key extends string>(
    stored: unknown,
    shape: MappingShape<Key>,
): ValueMapping<Key> | undefined {
    if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) {
        return undefined;
    }
    const record = stored as Record<string, unknown>;
    const mapping: Record<string, unknown> = {};
    for (const key of shape.keys) {
        const list = record[key];
        if (Array.isArray(list)) {
            mapping[key] = list.filter(isDeviceValue);
        }
    }
    const { einheit, zeitformat } = record;
    if (shape.additions.includes('einheit') && UNITS.includes(einheit as MappingUnit)) {
        mapping.einheit = einheit;
    } else if (shape.additions.includes('zeitformat') && typeof zeitformat === 'string' && zeitformat) {
        mapping.zeitformat = zeitformat;
    }
    return isEmptyMapping(mapping) ? undefined : (mapping as ValueMapping<Key>);
}

/**
 * Reading direction: the neutral value a device value maps to (n:1 — several device values may map
 * to one neutral value, a window's OPEN and TILTED → `offen`).
 *
 * @param mapping - The mapping; `undefined` for none.
 * @param keys - The neutral keys of its shape, in order: the first that lists the value wins.
 * @param value - The reported device value.
 * @returns The neutral value; `undefined` when no neutral value lists the device value.
 */
export function neutralOfDeviceValue<Key extends string>(
    mapping: ValueMapping<Key> | undefined,
    keys: readonly Key[],
    value: DeviceValue,
): Key | undefined {
    if (!mapping) {
        return undefined;
    }
    // Compared as text: a mapping typed in without the object stores text, the data point may report a number.
    return keys.find(key => mapping[key]?.some(deviceValue => String(deviceValue) === String(value)));
}

/**
 * Writing direction: the device value a neutral value writes — the first of its list (ADR-0120:
 * reading may map several device values, writing uses the first).
 *
 * @param mapping - The mapping; `undefined` for none.
 * @param key - The neutral value.
 * @returns The device value; `undefined` while the neutral value is not mapped yet or „nicht
 *   vorhanden“ (an empty list).
 */
export const deviceValueOfNeutral = <Key extends string>(
    mapping: ValueMapping<Key> | undefined,
    key: Key,
): DeviceValue | undefined => mapping?.[key]?.[0];

/**
 * The mapping with one neutral value set or taken out.
 *
 * @param mapping - The current mapping, `undefined` for none.
 * @param key - The neutral value.
 * @param values - Its device values (empty = „nicht vorhanden“); `undefined` takes the key out.
 * @returns The new mapping.
 */
export function withNeutralValues<Key extends string>(
    mapping: ValueMapping<Key> | undefined,
    key: Key,
    values: readonly DeviceValue[] | undefined,
): ValueMapping<Key> {
    const { [key]: _old, ...others } = (mapping ?? {}) as Record<string, unknown>;
    return (values === undefined ? others : { ...others, [key]: values }) as ValueMapping<Key>;
}

/** The addition of a mapping: a unit, a time format, or none. */
export type MappingAdditionValue = { einheit: MappingUnit } | { zeitformat: string } | undefined;

/**
 * The mapping with its addition replaced: it stores at most one of unit and time format.
 *
 * @param mapping - The current mapping, `undefined` for none.
 * @param addition - The new addition; `undefined` takes it out.
 * @returns The new mapping.
 */
export function withAddition<Key extends string>(
    mapping: ValueMapping<Key> | undefined,
    addition: MappingAdditionValue,
): ValueMapping<Key> {
    const { einheit: _unit, zeitformat: _format, ...values } = (mapping ?? {}) as Record<string, unknown>;
    return { ...values, ...addition } as ValueMapping<Key>;
}

/**
 * The mapping of a boolean data point: `trueKey` reads `true`, every other key `false` — or the
 * other way round with „Wert umkehren“.
 *
 * @param shape - The mapping's shape; it names the `trueKey`.
 * @param inverted - „Wert umkehren“ is on.
 * @returns The mapping.
 */
export function booleanMapping<Key extends string>(shape: MappingShape<Key>, inverted: boolean): ValueMapping<Key> {
    const values: Record<string, unknown> = Object.fromEntries(
        shape.keys.map(key => [key, [(key === shape.trueKey) !== inverted]]),
    );
    return values as ValueMapping<Key>;
}

/**
 * Whether a boolean data point's mapping is inverted: its `trueKey` writes `false`.
 *
 * @param mapping - The mapping, `undefined` for none.
 * @param shape - The mapping's shape.
 * @returns `true` only for an inverted mapping; no mapping reads as not inverted.
 */
export const isInvertedMapping = <Key extends string>(
    mapping: ValueMapping<Key> | undefined,
    shape: MappingShape<Key>,
): boolean => shape.trueKey !== undefined && mapping?.[shape.trueKey]?.[0] === false;
