/**
 * The list editor of a house type in the attribute panel: the entry list, the detail of the selected
 * entry and the hidden base fields of the numbered binding (ADR-0121 with its Nachtrag 2026-11-28,
 * the Zustandseditor pattern of ADR-0104).
 *
 * @module widgets/families/heating/shared/entryListFields
 * @remarks
 * Entry n stores the binding of a subset with its number before every suffix (`soll3`,
 * `soll3Object`, `betriebsart3Zuordnung`, `bezeichnung3`), counted by `eintragAnzahl`
 * (the type's list declaration, shape in `widgets/families/heating/shared/entryListShape`). Three kinds of fields:
 * 1. the declaration's counter `eintragAnzahl`, a data-bearing custom field (whole number 0…99,
 *    default 0): the entry list with its edits (`widgets/families/heating/shared/EntryList`). The group must own a data
 *    key, so vis-2 renders its body (`hasValues`);
 * 2. per data field of the binding building block a hull named `eintrag:<field>` — no data key, so
 *    under a multi-selection vis-2 keeps it (its name is counted once per widget, see
 *    `core/fields/stateEditorFields`) — rendering that field of the selected entry through vis-2's `Editor`
 *    (`widgets/families/shared/EntryDetailField`, the fields of entry n being the binding building block
 *    `heatingBindingFields(subset, n)`); hidden without entries;
 * 3. on option ({@link EntryListOptions.valves}) the valve counter `ventilAnzahl`: the valve list
 *    filtered to the selected entry's zone (`widgets/families/heating/shared/EntryValveField`), each valve with its
 *    Ventilzustand where the type declares it ({@link EntryListOptions.valveState}); hidden without
 *    entries;
 * 4. per Bedeutung of the subset its base field, declared once, hidden, as an id field: the host
 *    takes `soll1…soll99` for ids by its digit rule (name minus up to two trailing digits is a
 *    declared id field) and subscribes them. Only the assistant sees them (`describe_widget_type`
 *    lists hidden fields): their label tells it to leave them empty.
 *
 * The editor knows the type's list declaration (subset and counted list,
 * `widgets/families/heating/shared/entryListShape`) as a parameter, not the type. A widget reads the numbered fields up
 * to the counter through the Lese-Naht (`numberedMeaningPickFields`) of the same declaration, not
 * through these field declarations.
 */
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { heatingBindingFields, meaningIdField } from './bindingFields';
import EntryDetailField, { entryDetailGroups } from '@/widgets/families/shared/EntryDetailField';
import EntryList from './EntryList';
import EntryValveField from './EntryValveField';
import { VALVE_LIST } from './meaningCatalog';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { valveCounterField, type ValveListOptions } from './valveListFields';

import type { EntryFieldsOf } from '@/widgets/families/shared/EntryDetailField';
import type { EntryListDeclaration, EntryListSpec } from './entryListShape';
import type { MeaningSubset } from './meaningCatalog';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The label of every hidden base field: read only by the assistant. */
const BASE_LABEL = 'heating_basis_leer';

/** The name prefix of the detail hulls: no data key starts with it. */
export const ENTRY_DETAIL_PREFIX = 'eintrag:';

/** The binding building block of entry n, one function per subset: the hulls remember their groups per function. */
const fieldsOfSubset = new WeakMap<MeaningSubset, EntryFieldsOf>();

/**
 * The fields of entry n of a subset's list: its binding building block.
 *
 * @param subset - The Bedeutungen each entry offers.
 * @returns The same function for the same subset.
 */
const entryFieldsOf = (subset: MeaningSubset): EntryFieldsOf => {
    let fieldsOf = fieldsOfSubset.get(subset);
    if (!fieldsOf) {
        fieldsOf = (entry?: number) => heatingBindingFields(subset, entry);
        fieldsOfSubset.set(subset, fieldsOf);
    }
    return fieldsOf;
};

/**
 * Options of {@link heatingEntryListFields}; the valves' Ventilzustand as the type declares it
 * (`widgets/families/heating/shared/typeDeclaration`), offered where left out.
 */
export interface EntryListOptions extends ValveListOptions {
    /**
     * The detail of an entry lists the valves of its zone (`ventil{m}Zone` = n) and adds to them —
     * the Raumübersicht. Off where another list assigns the valves (the Fußbodenheizung's circuits).
     */
    readonly valves?: boolean;
}

/**
 * Builds the entry fields of a house type.
 *
 * @param declaration - The type's list declaration: the Bedeutungen each entry offers and the list.
 * @param options - See {@link EntryListOptions}.
 * @param options.valves - The detail lists the valves of the entry's zone; off by default.
 * @param options.valveState - Each valve there carries its Ventilzustand; it does where left out.
 * @returns The list `eintragAnzahl`, the detail hulls of the selected entry (on option followed by
 *   its valves, `ventilAnzahl`), then the hidden base field of every Bedeutung of the subset.
 */
export function heatingEntryListFields(
    declaration: EntryListDeclaration<unknown>,
    { valves = false, valveState = true }: EntryListOptions = {},
): RxWidgetInfoAttributesField[] {
    const { subset } = declaration;
    const spec: EntryListSpec = { ...declaration, valves, valveState };
    const fieldsOf = entryFieldsOf(subset);
    const noEntries = (data: WidgetData): boolean => numberedListCountOf(spec.list, data) === 0;
    return [
        {
            name: spec.list.counter,
            type: 'custom',
            label: spec.listLabel,
            noBinding: true,
            // A whole number within the host's digit rule; anything else reads as unset, i.e. no entry.
            default: 0,
            storedValue: { whole: { min: 0, max: spec.list.max } },
            component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
                <EntryList
                    spec={spec}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )),
        } as ExtendedField,
        ...entryDetailGroups(fieldsOf).map(([lead], group) => ({
            name: `${ENTRY_DETAIL_PREFIX}${lead.name}`,
            type: 'custom' as const,
            label: (lead as { label?: string }).label ?? '',
            noBinding: true,
            hidden: noEntries,
            component: guardWidgetData((_field: unknown, data, _onDataChange, props) => (
                <EntryDetailField
                    list={spec.list}
                    fieldsOf={fieldsOf}
                    group={group}
                    data={data}
                    props={props}
                />
            )),
        })),
        ...(valves
            ? [
                  valveCounterField(
                      VALVE_LIST.listLabel,
                      (data, onDataChange, props) => (
                          <EntryValveField
                              spec={spec}
                              data={data}
                              onDataChange={onDataChange}
                              props={props}
                          />
                      ),
                      noEntries,
                  ),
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
