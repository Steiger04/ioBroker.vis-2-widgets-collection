/**
 * The list editor of a house type in the attribute panel: the entry list, the detail of the selected
 * entry and the hidden base fields of the numbered binding (ADR-0121 with its Nachtrag 2026-11-28,
 * the Zustandseditor pattern of ADR-0104).
 *
 * @module lib/heating/entryListFields
 * @remarks
 * Entry n stores the binding of a subset with its number before every suffix (`soll3`,
 * `soll3Object`, `betriebsart3Zuordnung`, `bezeichnung3`), counted by `eintragAnzahl`
 * (`ENTRY_LIST`, shape in `lib/heating/entryListShape`). Three kinds of fields:
 * 1. the counter `eintragAnzahl`, a data-bearing custom field (whole number 0…99, default 0): the
 *    entry list with its edits (`lib/heating/EntryList`). The group must own a data key, so vis-2
 *    renders its body (`hasValues`);
 * 2. per data field of the binding building block a hull named `eintrag:<field>` — no data key, so
 *    under a multi-selection vis-2 keeps it (its name is counted once per widget, see
 *    `lib/stateEditorFields`) — rendering that field of the selected entry through vis-2's `Editor`
 *    (`lib/heating/EntryDetailField`); hidden without entries;
 * 3. on option ({@link EntryListOptions.valves}) the valve counter `ventilAnzahl`: the flat valve
 *    list filtered to the selected entry's zone (`lib/heating/EntryValveField`); hidden without
 *    entries;
 * 4. per Bedeutung of the subset its base field, declared once, hidden, as an id field: the host
 *    takes `soll1…soll99` for ids by its digit rule (name minus up to two trailing digits is a
 *    declared id field) and subscribes them. Only the assistant sees them (`describe_widget_type`
 *    lists hidden fields): their label tells it to leave them empty.
 *
 * The editor knows the subset as a parameter, not the type. A widget reads the numbered fields up
 * to the counter through the Lese-Naht (`numberedMeaningPickFields`), not through these
 * declarations.
 */
import { guardWidgetData } from '../fieldFactories';
import { translate } from '../translate';
import { meaningIdField } from './bindingFields';
import EntryDetailField, { entryDetailGroups } from './EntryDetailField';
import EntryList from './EntryList';
import { entryListOf } from './entryListShape';
import { UNNAMED_ENTRY } from './entryName';
import EntryValveField from './EntryValveField';
import { ENTRY_LIST, VALVE_LIST } from './meaningCatalog';
import { numberedListCountOf } from './numberedList';

import type { MeaningSubset } from './meaningCatalog';
import type { EntryListSpec } from './useEntryList';
import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The label of every hidden base field: read only by the assistant. */
const BASE_LABEL = 'heating_basis_leer';

/** The name prefix of the detail hulls: no data key starts with it. */
export const ENTRY_DETAIL_PREFIX = 'eintrag:';

/**
 * The number of list entries in words: „1 heating zone“, „3 heating zones“.
 *
 * @param count - The number of entries.
 * @returns The translated text.
 */
export const zoneCountText = (count: number): string =>
    count === 1 ? translate('heating_heizzonen_eine') : translate('heating_heizzonen', String(count));

/** Options of {@link heatingEntryListFields}. */
export interface EntryListOptions {
    /** The translation key (one `%s`, the entry number) of an entry without Bezeichnung. */
    readonly unnamedLabel?: string;
    /**
     * The detail of an entry lists the valves of its zone (`ventil{m}Zone` = n) and adds to them —
     * the Raumübersicht. Off where another list assigns the valves (the Fußbodenheizung's circuits).
     */
    readonly valves?: boolean;
}

/**
 * Builds the entry fields of a house type.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @param options - See {@link EntryListOptions}.
 * @param options.unnamedLabel - The label of an unnamed entry; „Heating zone n“ by default.
 * @param options.valves - The detail lists the valves of the entry's zone; off by default.
 * @returns The list `eintragAnzahl`, the detail hulls of the selected entry (on option followed by
 *   its valves, `ventilAnzahl`), then the hidden base field of every Bedeutung of the subset.
 */
export function heatingEntryListFields(
    subset: MeaningSubset,
    { unnamedLabel = UNNAMED_ENTRY, valves = false }: EntryListOptions = {},
): RxWidgetInfoAttributesField[] {
    const spec: EntryListSpec = { subset, list: entryListOf(subset), unnamedLabel, valves };
    const noEntries = (data: WidgetData): boolean => numberedListCountOf(spec.list, data) === 0;
    return [
        {
            name: ENTRY_LIST.counter,
            type: 'custom',
            label: 'heating_eintraege',
            noBinding: true,
            // A whole number within the host's digit rule; anything else reads as unset, i.e. no entry.
            default: 0,
            storedValue: { whole: { min: 0, max: ENTRY_LIST.max } },
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <EntryList
                    spec={spec}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        } as ExtendedField,
        ...entryDetailGroups(subset).map(([lead], group) => ({
            name: `${ENTRY_DETAIL_PREFIX}${lead.name}`,
            type: 'custom' as const,
            label: (lead as { label?: string }).label ?? '',
            noBinding: true,
            hidden: noEntries,
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <EntryDetailField
                    spec={spec}
                    group={group}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        })),
        ...(valves
            ? [
                  {
                      name: VALVE_LIST.counter,
                      type: 'custom',
                      label: VALVE_LIST.listLabel,
                      noBinding: true,
                      hidden: noEntries,
                      // The counter: a whole number within the host's digit rule; anything else reads as
                      // unset, i.e. no valve (lib/usableWidgetData).
                      default: 0,
                      storedValue: { whole: { min: 0, max: VALVE_LIST.max } },
                      component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                          <EntryValveField
                              spec={spec}
                              data={data}
                              onDataChange={onDataChange}
                              props={props}
                          />
                      )),
                  } as ExtendedField,
              ]
            : []),
        ...subset.meanings.map(field => ({
            ...meaningIdField(field),
            // Only the assistant reads it: it must not take the base field for entry 1.
            label: BASE_LABEL,
            hidden: () => true,
        })),
    ];
}
