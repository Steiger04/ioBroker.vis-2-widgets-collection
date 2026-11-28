/**
 * The list entries of a house type in the attribute panel: the counter and the hidden base fields of
 * the numbered binding (ADR-0121 with its Nachtrag 2026-11-28).
 *
 * @module lib/heating/entryListFields
 * @remarks
 * Entry n stores the binding of a subset with its number before every suffix (`soll3`,
 * `soll3Object`, `betriebsart3Zuordnung`, `bezeichnung3`), counted by `eintragAnzahl`
 * (`ENTRY_LIST`). Two kinds of fields:
 * 1. the counter `eintragAnzahl`, a data-bearing custom field (whole number 0…99, default 0): for now
 *    it states the number of entries; the list editor takes its place;
 * 2. per Bedeutung of the subset its base field, declared once, hidden, as an id field: the host
 *    takes `soll1…soll99` for ids by its digit rule (name minus up to two trailing digits is a
 *    declared id field) and subscribes them. Only the assistant sees them (`describe_widget_type`
 *    lists hidden fields): their label tells it to leave them empty.
 *
 * A widget reads the numbered fields up to the counter through the Lese-Naht
 * (`numberedMeaningPickFields`), not through these declarations.
 */
import { Typography } from '@mui/material';

import { guardWidgetData } from '../fieldFactories';
import { translate } from '../translate';
import { meaningIdField } from './bindingFields';
import { ENTRY_LIST } from './meaningCatalog';
import { entryCountOf } from './meaningPick';

import type { MeaningSubset } from './meaningCatalog';
import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The label of every hidden base field: read only by the assistant. */
const BASE_LABEL = 'heating_basis_leer';

/**
 * The number of list entries in words: „1 heating zone“, „3 heating zones“.
 *
 * @param count - The number of entries.
 * @returns The translated text.
 */
export const zoneCountText = (count: number): string =>
    count === 1 ? translate('heating_heizzonen_eine') : translate('heating_heizzonen', String(count));

/**
 * Builds the entry fields of a house type.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @returns The counter `eintragAnzahl`, then the hidden base field of every Bedeutung of the subset.
 */
export function heatingEntryListFields(subset: MeaningSubset): RxWidgetInfoAttributesField[] {
    return [
        {
            name: ENTRY_LIST.counter,
            type: 'custom',
            label: 'heating_eintraege',
            noBinding: true,
            // A whole number within the host's digit rule; anything else reads as unset, i.e. no entry.
            default: 0,
            storedValue: { whole: { min: 0, max: ENTRY_LIST.max } },
            component: guardWidgetData((_field: unknown, data) => (
                <Typography
                    variant="body2"
                    data-heating-entry-count=""
                >
                    {zoneCountText(entryCountOf(data))}
                </Typography>
            )),
        } as ExtendedField,
        ...subset.meanings.map(field => ({
            ...meaningIdField(field),
            // Only the assistant reads it: it must not take the base field for entry 1.
            label: BASE_LABEL,
            hidden: () => true,
        })),
    ];
}
