/**
 * How a type of the family reads its data: the one answer to „unset“ (ADR-0114) wherever its data are read.
 *
 * @module lib/datetime/readData
 * @remarks
 * At runtime the Lese-Naht has read every unset field that has a default as it (`lib/fieldDefaults`). The start
 * size and the plan tests read data the Lese-Naht never sees: `{}`, or only what a test sets. Through
 * {@link dataReading} they read the defaults of the same field definitions, by the same function, so a reading
 * site never answers „unset“ itself. Its type says so: the fields the type names as preset are set
 * ({@link ReadData}); a field without a default, or one that keeps its unset reading (`keepUnset`), stays
 * optional.
 */
import { fieldDefaultsOf, withFieldDefaults } from '../fieldDefaults';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/** The data of a type as it reads them: its preset fields — those with a default — are set. */
export type ReadData<TData, TPreset extends keyof TData> = TData & { readonly [K in TPreset]-?: NonNullable<TData[K]> };

/**
 * The reading of a type's data.
 *
 * @param groups - The type's field definitions, as its `getWidgetInfo().visAttrs`.
 * @param preset - The fields its type reads as set; each has a default in `groups`.
 * @returns The data with every unset field that has a default read as it: the same object when there is none,
 *   as after the Lese-Naht, else a copy.
 * @throws {Error} When a preset field has no default: its type would promise a value that is never read.
 */
export function dataReading<TData extends object, TPreset extends keyof TData & string>(
    groups: readonly RxWidgetInfoGroup[],
    preset: readonly TPreset[],
): (data: TData) => ReadData<TData, TPreset> {
    const defaults = fieldDefaultsOf(groups);
    const without = preset.filter(name => !defaults.has(name));
    if (without.length > 0) {
        throw new Error(`Preset fields without a default: ${without.join(', ')}`);
    }
    return data => {
        const read: object = withFieldDefaults(data, defaults);
        // The fill sets every preset field, which is what its type says.
        return read as ReadData<TData, TPreset>;
    };
}
