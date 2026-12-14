/**
 * How a type of the family reads its data: the one answer to „unset“ (ADR-0114) wherever its data are read.
 *
 * @module widgets/families/datetime/shared/readData
 * @remarks
 * At runtime the Lese-Naht has read every unset field that has a default as it (`core/util/fieldDefaults`). The start
 * size and the plan tests read data the Lese-Naht never sees: `{}`, or only what a test sets. Through
 * {@link dataReading} they read the defaults of the same field definitions, by the same function, so a reading
 * site never answers „unset“ itself. Its type says so: the fields the type names as preset are set
 * ({@link ReadData}); a field without a default, or one that keeps its unset reading (`keepUnset`), stays
 * optional. The list of preset fields is checked against the definitions when the module loads, both ways, so a
 * field that gains or loses a default cannot slip past it. The group `common` is left out of that check: it holds
 * the fields of the frame (`familyCommonFields`), which the frame reads, not the type.
 *
 * A preset checkbox reads as a boolean: the Lese-Naht keeps a stored `''` (it means something in most fields;
 * a bound one it hands as `false`), and it reads as the default here, as its reading sites read it before.
 */
import { fieldDefaultsOf, withFieldDefaults } from '@/core/util/fieldDefaults';
import { fieldRulesOf } from '@/core/util/usableWidgetData';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/** The data of a type as it reads them: its preset fields — those with a default — are set. */
export type ReadData<TData, TPreset extends keyof TData> = TData & { readonly [K in TPreset]-?: NonNullable<TData[K]> };

/**
 * The reading of a type's data.
 *
 * @param groups - The type's field definitions, as its `getWidgetInfo().visAttrs`.
 * @param preset - The fields its type reads as set: exactly those with a default in `groups` outside `common`.
 * @returns The data with every unset field that has a default, and every preset checkbox that holds no boolean,
 *   read as its default: the same object when there is none, as after the Lese-Naht, else a copy.
 * @throws {Error} When a preset field has no default (its type would promise a value that is never read), or a
 *   field with a default outside `common` is not preset (its type would leave optional what is always set).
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
    const own = fieldDefaultsOf(groups.filter(({ name }) => name !== 'common'));
    const unnamed = [...own.keys()].filter(name => !(preset as readonly string[]).includes(name));
    if (unnamed.length > 0) {
        throw new Error(`Fields with a default that are not preset: ${unnamed.join(', ')}`);
    }
    const { named } = fieldRulesOf(groups);
    const flags = preset.filter(name => named.get(name) === 'boolean');
    return data => {
        const filled = withFieldDefaults(data, defaults) as Record<string, unknown>;
        const notFlags = flags.filter(name => typeof filled[name] !== 'boolean');
        const read: object =
            notFlags.length === 0
                ? filled
                : { ...filled, ...Object.fromEntries(notFlags.map(name => [name, defaults.get(name)])) };
        // The fill sets every preset field, which is what its type says.
        return read as ReadData<TData, TPreset>;
    };
}
