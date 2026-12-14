/**
 * The value cell of the valve list (`ventilAnzahl`): one native id field per valve with a remove
 * button and below it the valve's Ventilzustand, then the add button (`widgets/families/heating/shared/valveListFields`); filtered to one Heizzone or to the
 * valves without a zone (ADR-0121 Nachtrag 2026-11-29, K1).
 *
 * @module widgets/families/heating/shared/ValveList
 * @remarks
 * Each valve's id field is rendered through vis-2's `Editor`, so it looks and picks like every id
 * field of the panel; vis-2 writes the id into all selected widgets and runs the field's own
 * `onChange` (the shared pick). `Editor` is a new function on every vis-2 render, so it is called,
 * not mounted (see `core/fields/StateEditor/StateDetailField`), in a component keyed by the valve's
 * name.
 *
 * Below each valve its Ventilzustand (ADR-0119 Nachtrag 2026-11-29), where the list offers it: its
 * native id field and, while it is bound, its Wertezuordnung rows (`ValueMappingField`, the cell a Bedeutung's mapping has).
 * The valve's pick prefills it from the valve's channel (`valveIdField`). The id field locks with
 * the valve's, the mapping also while the selected widgets hold different valves.
 *
 * Add and remove are edits of the valves' Nummernliste (`VALVE_NUMBERED_LIST`) through the list
 * operation (`widgets/families/shared/useNumberedListOperation`): locked while the selected widgets hold
 * different valve lists — every key of every valve, its object and zone reference included — or
 * the caller locks; an InfoBox says why. After a remove the focus goes to the following valve's
 * remove, else the previous one's, else to the add.
 *
 * The filter reads the Kreiszuordnung (`circuitAssignmentOf`):
 * - **none** (the Raumthermostat): every valve;
 * - **Zone n** (the detail of a house type's list entry): the valves of zone n; an added valve gets
 *   zone n in the same patch, and a remove moves every later valve up — those of other zones too;
 * - **ohne Zone** (below the Raumübersicht's entry list): the valves no entry shows any more, among
 *   them those of a removed entry — shown only while such valves exist, with an InfoBox, per valve
 *   its id as text and a remove, nothing else. When the last one is removed the caller takes the
 *   focus.
 */
import { Box } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useRef } from 'react';
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { vis2EditorOf } from '@/core/fields/StateEditor/StateDetailField';
import { translate } from '@/core/util/translate';
import { entryCountOf } from './entryListShape';
import { EditButton, EditorSlot } from '@/widgets/families/shared/panelParts';
import { NO_VALUE } from './readingFormat';
import { useNumberedListOperation } from '@/widgets/families/shared/useNumberedListOperation';
import ValueMappingField from './ValueMappingField';
import {
    circuitAssignmentOf,
    VALVE_NUMBERED_LIST,
    valveIdField,
    valveKeys,
    valveNumbersOf,
    valveStateIdField,
    valveStateKeys,
    valveStateMapped,
} from './valveListShape';
import { boundIdOf } from './zoneReading';

import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** Which valves the list shows: those of one Heizzone, or those without a zone. */
export type ValveFilter = { readonly zone: number } | 'unassigned';

/** Props of {@link ValveList}: what vis-2 hands the custom field, plus the filter. */
export type ValveListProps = {
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
    /** The valves shown; every valve where left out. */
    filter?: ValveFilter;
    /** Locks every edit, the valves' id fields included (the entry lists differ). */
    locked?: boolean;
    /** „ohne Zone“: the last valve is removed, the list goes — the caller takes the focus. */
    onEmptied?: () => void;
    /** Whether each valve shows its Ventilzustand and its pick prefills it; shown where left out. */
    valveState?: boolean;
};

/** Props of {@link ValveState}. */
type ValveStateProps = {
    /** The valve number. */
    m: number;
    /** vis-2's `Editor`; none: no id field. */
    Editor: ReturnType<typeof vis2EditorOf>;
    /** Locks the id field and the mapping, as the valve's own id field locks. */
    disabled: boolean;
    /**
     * Locks the mapping alone; where left out, as `disabled`. The mapping reads the first selected
     * widget and writes into all, so it locks while the selected widgets hold different valves.
     */
    mappingDisabled?: boolean;
    /** The data vis-2 hands the field. */
    data: WidgetData;
    /** Writes a patch into every selected widget. */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
};

/**
 * Valve `m`'s Ventilzustand: its id field and, while bound, its Wertezuordnung. The circuit list
 * shows it the same way.
 *
 * @param stateProps See {@link ValveStateProps}.
 * @param stateProps.m The valve number.
 * @param stateProps.Editor vis-2's `Editor`.
 * @param stateProps.disabled Locks the id field and the mapping.
 * @param stateProps.mappingDisabled Locks the mapping alone.
 * @param stateProps.data The data vis-2 hands the field.
 * @param stateProps.onDataChange Writes a patch into every selected widget.
 * @param stateProps.props The vis-2 editor context.
 * @returns The id field and the mapping rows.
 */
export function ValveState({
    m,
    Editor,
    disabled,
    mappingDisabled = disabled,
    data,
    onDataChange,
    props,
}: ValveStateProps): React.JSX.Element {
    const first = readSelectedWidgetDatas(data, props)[0];
    const bound = boundIdOf(first, valveStateKeys(m).field) !== undefined;
    return (
        <Box sx={{ pl: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {Editor && (
                <EditorSlot
                    Editor={Editor}
                    field={valveStateIdField(m)}
                    disabled={disabled || undefined}
                />
            )}
            {bound && (
                <ValueMappingField
                    mapped={valveStateMapped(m)}
                    disabled={mappingDisabled}
                    data={data}
                    onDataChange={onDataChange}
                    props={props}
                />
            )}
        </Box>
    );
}

/**
 * Renders the valve list.
 *
 * @param fieldProps See {@link ValveListProps}.
 * @param fieldProps.data The data vis-2 hands the field.
 * @param fieldProps.onDataChange Writes a patch into every selected widget.
 * @param fieldProps.props The vis-2 editor context.
 * @param fieldProps.filter The valves shown; every valve where left out.
 * @param fieldProps.locked Locks every edit.
 * @param fieldProps.onEmptied Takes the focus when the last valve without a zone is removed.
 * @param fieldProps.valveState Whether each valve shows its Ventilzustand.
 * @returns The valve rows and the add button; „ohne Zone“: the InfoBox and the rows, nothing while
 *   every valve has a zone.
 */
function ValveList({
    data,
    onDataChange,
    props,
    filter,
    locked = false,
    onEmptied,
    valveState = true,
}: ValveListProps): React.JSX.Element | null {
    const widgets = readSelectedWidgetDatas(data, props);
    const first = widgets[0];
    /** The Kreiszuordnung, as the widget reads it: a reference beyond the entries names no zone. */
    const assignment = circuitAssignmentOf(first, entryCountOf(first));
    const unassigned = filter === 'unassigned';
    const zone = filter === undefined || unassigned ? undefined : filter.zone;
    const shown: readonly number[] = unassigned
        ? assignment.unassigned
        : zone === undefined
          ? valveNumbersOf(first)
          : assignment.valvesOf(zone);
    const addLabel = translate('heating_ventil_hinzufuegen');
    const listRef = useRef<HTMLDivElement>(null);
    const operation = useNumberedListOperation({
        list: VALVE_NUMBERED_LIST,
        widgets,
        onDataChange,
        listRef,
        locked,
        shown,
        addedEntry: zone === undefined ? undefined : m => ({ [valveKeys(m).zone]: zone }),
        focusList: unassigned
            ? onEmptied
            : () => listRef.current?.querySelector<HTMLElement>('[data-valve-add] button')?.focus(),
    });
    const Editor = vis2EditorOf(props);
    const removeLabel = translate('heating_ventil_entfernen');

    if (unassigned) {
        if (!shown.length) {
            return null;
        }
        return (
            <Box
                data-unassigned-valves
                ref={listRef}
                sx={{ mt: 1 }}
            >
                <InfoBox text={translate('heating_ventile_ohne_zone')} />
                {shown.map(m => {
                    const id = first[valveKeys(m).field];
                    return (
                        <Box
                            key={m}
                            sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                        >
                            <Box
                                component="span"
                                data-unassigned-valve={m}
                                sx={{
                                    flex: 1,
                                    minWidth: 0,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {typeof id === 'string' && id ? id : NO_VALUE}
                            </Box>
                            <EditButton
                                operation={operation}
                                edit={{ kind: 'remove', entry: m }}
                                label={removeLabel}
                                rowFocus
                            >
                                <DeleteIcon />
                            </EditButton>
                        </Box>
                    );
                })}
            </Box>
        );
    }

    return (
        <Box
            data-valve-list
            ref={listRef}
        >
            {shown.map(m => (
                <Box key={valveKeys(m).field}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            {Editor && (
                                <EditorSlot
                                    Editor={Editor}
                                    field={valveIdField(m, { valveState })}
                                    disabled={locked || undefined}
                                />
                            )}
                        </Box>
                        <EditButton
                            operation={operation}
                            edit={{ kind: 'remove', entry: m }}
                            label={removeLabel}
                            rowFocus
                        >
                            <DeleteIcon />
                        </EditButton>
                    </Box>
                    {valveState && (
                        <ValveState
                            m={m}
                            Editor={Editor}
                            disabled={locked}
                            mappingDisabled={locked || operation.differs}
                            data={data}
                            onDataChange={onDataChange}
                            props={props}
                        />
                    )}
                </Box>
            ))}
            {/* Marks the add for the focus: its text may hold any character, a selector on it would not. */}
            <Box
                component="span"
                data-valve-add
                sx={{ display: 'contents' }}
            >
                <EditButton
                    operation={operation}
                    edit={{ kind: 'add' }}
                    label={addLabel}
                >
                    <AddIcon />
                </EditButton>
            </Box>
            {operation.differs && <InfoBox text={translate('heating_ventile_verschieden')} />}
        </Box>
    );
}

export default ValveList;
