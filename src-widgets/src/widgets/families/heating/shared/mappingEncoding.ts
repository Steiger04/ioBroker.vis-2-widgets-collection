/**
 * How the values of a data point map onto neutral values, and the Wertezuordnung that follows for a
 * state: what a pick prefills from the object it picks (ADR-0120). Which role stands for which
 * encoding is knowledge of the family.
 *
 * @module widgets/families/heating/shared/mappingEncoding
 */
import { convertToOidType } from '@/core/state/useValueState';
import { booleanMapping } from './valueMapping';

import type { OidType } from '@/types';
import type { DeviceValue, MappingShape, ValueMapping } from './valueMapping';

/**
 * How the values of a data point map onto the neutral values:
 * - `boolean`: a boolean data point; `true` reads as the shape's `trueKey`, or — `inverted` — as
 *   the other key (a role that names the disturbed state, such as `indicator.unreach`).
 * - `labels`: the labels of the value list (`common.states`), compared without case; the state is
 *   recognised only when every label maps. A neutral value takes the device values of its labels
 *   in the order listed here (the first is the write value).
 */
export type MappingEncoding<Key extends string> =
    | { readonly kind: 'boolean'; readonly inverted: boolean }
    | { readonly kind: 'labels'; readonly labels: readonly (readonly [label: string, neutral: Key])[] };

/**
 * The value list of a state as label per device value.
 *
 * @param common - The state's `common`.
 * @returns The device values with their labels, in their listed order; none without a value list.
 */
export const valueListOf = (common: ioBroker.StateCommon): [DeviceValue, string][] | undefined => {
    const { states } = common;
    const type = common.type as OidType | undefined;
    if (Array.isArray(states)) {
        return states.length > 0 ? states.map(label => [String(label), String(label)]) : undefined;
    }
    if (states && typeof states === 'object' && Object.keys(states).length > 0) {
        // A key is a device value in the data point's type, as the panel and the write chain take it.
        return Object.entries(states).map(([key, label]) => [convertToOidType(key, type) ?? key, String(label)]);
    }
    return undefined;
};

/**
 * The mapping an encoding yields for a state.
 *
 * @param encoding - The encoding.
 * @param shape - The shape of the mapping.
 * @param common - The state's `common`.
 * @returns The mapping; `undefined` when the state does not fit the encoding (not boolean, no value
 *   list, a label that maps onto no neutral value).
 */
export const mappingOfEncoding = <Key extends string>(
    encoding: MappingEncoding<Key>,
    shape: MappingShape<Key>,
    common: ioBroker.StateCommon,
): ValueMapping<Key> | undefined => {
    if (encoding.kind === 'boolean') {
        return common.type === 'boolean' ? booleanMapping(shape, encoding.inverted) : undefined;
    }
    const valueList = valueListOf(common);
    if (!valueList) {
        return undefined;
    }
    const neutralOf = (label: string): Key | undefined =>
        encoding.labels.find(([known]) => known.toUpperCase() === label.trim().toUpperCase())?.[1];
    if (valueList.some(([, label]) => neutralOf(label) === undefined)) {
        return undefined;
    }
    const mapping: Partial<Record<Key, DeviceValue[]>> = {};
    for (const [known, neutral] of encoding.labels) {
        if (!shape.keys.includes(neutral)) {
            // A label of the encoding the shape has no neutral value for (VACATION of a pair).
            continue;
        }
        for (const [value, label] of valueList) {
            if (label.trim().toUpperCase() === known.toUpperCase()) {
                (mapping[neutral] ??= []).push(value);
            }
        }
    }
    return Object.keys(mapping).length > 0 ? mapping : undefined;
};
