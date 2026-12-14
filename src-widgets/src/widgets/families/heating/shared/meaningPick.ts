/**
 * The pick of a Bedeutung's id field: the options the shared pick chain runs it with, the same in
 * the editor (`createIdField`) and wherever the Lese-Naht reads it.
 *
 * @module widgets/families/heating/shared/meaningPick
 * @remarks
 * A Bedeutung is a Hilfs-ID with „real range only“ (`inventRange: false`, ADR-0119/0120); one with
 * fixed values also derives its Wertezuordnung from the picked data point
 * (`widgets/families/heating/shared/recognition`). A list type reads its numbered Bedeutungen from its data, up to its
 * counter ({@link numberedMeaningPickFields}, ADR-0121 Nachtrag 2026-11-28), as its list
 * declaration names them (Nachtrag 2026-11-29).
 */
import { MEANINGS, meaningKeys } from './meaningCatalog';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { mappingPickDerivation } from './recognition';

import type { PickDerivation } from '@/core/fields/commonObjectFields';
import type { DataPickFields, OidPickField } from '@/core/fields/pickedWidgetData';
import type { EntryListDeclaration } from './entryListShape';
import type { MeaningField } from './meaningCatalog';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The options of a Bedeutung's pick. */
export interface MeaningPickOptions {
    readonly inventRange: false;
    readonly pickDerivation?: PickDerivation;
}

/**
 * The options of a Bedeutung's pick.
 *
 * @param field - The Bedeutung.
 * @param entry - The entry number; none for the unnumbered case.
 */
export const meaningPickOptions = (field: MeaningField, entry?: number): MeaningPickOptions =>
    MEANINGS[field].mapping
        ? { inventRange: false, pickDerivation: mappingPickDerivation(field, entry) }
        : { inventRange: false };

/**
 * A Bedeutung's id field as the Lese-Naht reads it (`oidPickFieldsOf` of its `createIdField`).
 *
 * @param field - The Bedeutung.
 * @param entry - The entry number; none for the unnumbered case.
 */
export const meaningPickField = (field: MeaningField, entry?: number): OidPickField => ({
    name: meaningKeys(field, entry).field,
    allowedTypes: MEANINGS[field].valueTypes,
    ...meaningPickOptions(field, entry),
});

/**
 * The Lese-Naht of a list type's numbered Bedeutungen, built from its data (ADR-0121 Nachtrag
 * 2026-11-28, checkpoint 2): for n = 1 … the counter, the one-field reading
 * ({@link meaningPickField}) of every Bedeutung of the subset — the object and the Wertezuordnung
 * the pick of `soll{n}`, `betriebsart{n}` … would have stored. Nothing beyond the counter is read.
 *
 * @param declaration - The type's list declaration.
 * @param declaration.subset - The Bedeutungen each entry offers.
 * @param declaration.list - The counted list: its counter bounds the reading.
 * @returns The reading a widget class hands the Lese-Naht (`Generic`'s `dataPickFieldsOf`).
 */
export const numberedMeaningPickFields =
    ({ subset, list }: EntryListDeclaration<unknown>): DataPickFields =>
    (data: WidgetData): OidPickField[] =>
        Array.from({ length: numberedListCountOf(list, data) }, (_, index) =>
            subset.meanings.map(field => meaningPickField(field, index + 1)),
        ).flat();
