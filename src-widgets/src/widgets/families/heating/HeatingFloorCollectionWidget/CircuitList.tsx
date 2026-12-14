/**
 * The value cell of the Fußbodenheizung's circuit list (`ventilAnzahl`): every valve is a circuit,
 * numbered by its place (ADR-0121 Nachtrag 2026-11-28, Nachtrag 2026-11-29 K1).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/CircuitList
 * @remarks
 * Per circuit its number, the valve pick, its label `ventil{m}Bezeichnung` (a native text field
 * through vis-2's `Editor`, called, not mounted; empty reads „Kreis m“), its zone choice („nicht
 * belegt“ first, then the zones by `bezeichnung{n}` or „Heizzone n“; a compact MUI `Select` writing
 * `ventil{m}Zone`, `null` for „nicht belegt“, read through the Kreiszuordnung and written through the
 * list operation's multi-pick guard) and — where the type declares it — its Ventilzustand as the
 * valve list shows it (`ValveState`: id field, and while bound its Wertezuordnung), moved up and down
 * because the order is the circuit number.
 *
 * Add, move and remove are edits of the circuit list (`CIRCUIT_LIST`) through the list operation
 * (`widgets/families/shared/useNumberedListOperation`), so label and zone move with their circuit; every edit
 * hands the focus to the list. A multi-pick (`widgets/families/heating/shared/MultiIdDialog`) appends circuits in
 * natural id order, prefilling only each circuit's Ventilzustand (`widgets/families/heating/HeatingFloorCollectionWidget/pickedCircuits`), in
 * one patch. Every edit — the valve pick, label, zone choice and Ventilzustand included — is locked while the selected widgets hold
 * different circuits (zones and labels included); an InfoBox says why. The list follows the vis-2
 * host theme (`StateEditorSurface`), its menus included.
 */
import { Box, MenuItem, Select } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoveDownIcon from '@mui/icons-material/ArrowDownward';
import MoveUpIcon from '@mui/icons-material/ArrowUpward';
import DeleteIcon from '@mui/icons-material/Delete';
import MultiPickIcon from '@mui/icons-material/PlaylistAdd';
import { useRef, useState } from 'react';
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import StateEditorSurface, { STATE_EDITOR_ROW_HEIGHT } from '@/core/fields/StateEditor/StateEditorSurface';
import { vis2EditorOf } from '@/core/fields/StateEditor/StateDetailField';
import { translate } from '@/core/util/translate';
import { entryCountOf } from '@/widgets/families/heating/shared/entryListShape';
import { entryName } from '@/widgets/families/heating/shared/entryName';
import { VALVE_LIST } from '@/widgets/families/heating/shared/meaningCatalog';
import MultiIdDialog from '@/widgets/families/heating/shared/MultiIdDialog';
import { EditButton, EditorSlot, ListButton } from '@/widgets/families/shared/panelParts';
import { pickedCircuitsAsync } from './pickedCircuits';
import { useNumberedListOperation } from '@/widgets/families/shared/useNumberedListOperation';
import { ValveState } from '@/widgets/families/heating/shared/ValveList';
import {
    circuitAssignmentOf,
    CIRCUIT_LIST,
    circuitLabelKey,
    circuitZonePatch,
    valveIdField,
    valveKeys,
} from '@/widgets/families/heating/shared/valveListShape';

import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

/** Props of {@link CircuitList}: what vis-2 hands the custom field. */
export type CircuitListProps = {
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
    /** Whether each circuit shows its Ventilzustand and its pick prefills it; shown where left out. */
    valveState?: boolean;
};

/** The zones a circuit can be assigned to, in entry order: Bezeichnung, else „Heizzone n“. */
const zoneNamesOf = (data: WidgetData): string[] =>
    Array.from({ length: entryCountOf(data) }, (_, i) => entryName(data, i + 1));

/**
 * The native text field of circuit `m`'s label.
 *
 * @param m - The circuit number.
 * @returns The field vis-2 renders through `Editor`.
 */
const circuitLabelField = (m: number): RxWidgetInfoAttributesField => ({
    name: circuitLabelKey(m),
    type: 'text',
    label: 'heating_kreis_bezeichnung',
});

/**
 * The zone choice of one circuit.
 *
 * @param props - The choice.
 * @param props.m - The circuit number.
 * @param props.zone - Its zone by the Kreiszuordnung; none: „nicht belegt“.
 * @param props.zones - The zone names, in entry order.
 * @param props.disabled - The edit is locked.
 * @param props.onChange - Writes the patch.
 * @returns A compact select.
 */
function ZoneSelect({
    m,
    zone,
    zones,
    disabled,
    onChange,
}: {
    m: number;
    zone: number | undefined;
    zones: readonly string[];
    disabled: boolean;
    onChange: (patch: WidgetData) => void;
}): React.JSX.Element {
    const value = zone ?? '';
    return (
        <Select<number | ''>
            variant="standard"
            size="small"
            displayEmpty
            fullWidth
            disabled={disabled}
            value={value}
            onChange={event => {
                const next = event.target.value;
                onChange(circuitZonePatch(m, next === '' ? undefined : Number(next)));
            }}
            slotProps={{ input: { 'aria-label': translate('heating_kreis_zone', String(m)) } }}
            sx={{ fontSize: 'inherit', minWidth: 0 }}
        >
            <MenuItem
                value=""
                dense
            >
                {translate('heating_nicht_belegt')}
            </MenuItem>
            {zones.map((name, i) => (
                <MenuItem
                    key={i + 1}
                    value={i + 1}
                    dense
                >
                    {name}
                </MenuItem>
            ))}
        </Select>
    );
}

/**
 * Renders the circuit list.
 *
 * @param fieldProps See {@link CircuitListProps}.
 * @param fieldProps.data The data vis-2 hands the field.
 * @param fieldProps.onDataChange Writes a patch into every selected widget.
 * @param fieldProps.props The vis-2 editor context.
 * @param fieldProps.valveState Whether each circuit shows its Ventilzustand.
 * @returns The circuit rows, the add and the multi-pick.
 */
function CircuitList({ data, onDataChange, props, valveState = true }: CircuitListProps): React.JSX.Element {
    const widgets = readSelectedWidgetDatas(data, props);
    const listRef = useRef<HTMLDivElement>(null);
    const operation = useNumberedListOperation({ list: CIRCUIT_LIST, widgets, onDataChange, listRef });
    const { first, count, differs } = operation;
    const Editor = vis2EditorOf(props);
    /** The Kreiszuordnung, as the widget reads it: a reference beyond the zones names none. */
    const assignment = circuitAssignmentOf(first, entryCountOf(first));
    const zones = zoneNamesOf(first);
    const [picking, setPicking] = useState(false);
    const pick = (ids: string[]): Promise<void> =>
        operation.pick(async () => {
            const picked = await pickedCircuitsAsync(props.context.socket, first, ids, { valveState });
            if (picked) {
                operation.write(picked.patch);
            }
        });

    return (
        <StateEditorSurface props={props}>
            <Box
                data-circuit-list
                ref={listRef}
                tabIndex={-1}
                aria-label={translate('heating_heizkreise_feld')}
                sx={{ outline: 'none', '& [data-circuit]': { minHeight: STATE_EDITOR_ROW_HEIGHT } }}
            >
                {Array.from({ length: count }, (_, i) => i + 1).map(m => (
                    <Box
                        key={valveKeys(m).field}
                        data-circuit={m}
                        sx={{ py: 0.25, borderBottom: 1, borderColor: 'divider' }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Box
                                component="span"
                                data-circuit-number=""
                                sx={{ minWidth: 20, textAlign: 'right', color: 'text.secondary' }}
                            >
                                {m}
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                {Editor && (
                                    <EditorSlot
                                        Editor={Editor}
                                        field={valveIdField(m, { valveState })}
                                        disabled={differs || undefined}
                                    />
                                )}
                            </Box>
                            <EditButton
                                operation={operation}
                                edit={{ kind: 'move', entry: m, to: m - 1 }}
                                label={translate('heating_kreis_hoch', String(m))}
                            >
                                <MoveUpIcon />
                            </EditButton>
                            <EditButton
                                operation={operation}
                                edit={{ kind: 'move', entry: m, to: m + 1 }}
                                label={translate('heating_kreis_runter', String(m))}
                            >
                                <MoveDownIcon />
                            </EditButton>
                            <EditButton
                                operation={operation}
                                edit={{ kind: 'remove', entry: m }}
                                label={translate('heating_kreis_entfernen', String(m))}
                            >
                                <DeleteIcon />
                            </EditButton>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 3 }}>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                {Editor && (
                                    <EditorSlot
                                        Editor={Editor}
                                        field={circuitLabelField(m)}
                                        disabled={differs || undefined}
                                    />
                                )}
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <ZoneSelect
                                    m={m}
                                    zone={assignment.zoneOf(m)}
                                    zones={zones}
                                    disabled={differs}
                                    onChange={operation.update}
                                />
                            </Box>
                        </Box>
                        {valveState && (
                            <Box sx={{ pl: 3 }}>
                                <ValveState
                                    m={m}
                                    Editor={Editor}
                                    disabled={differs}
                                    data={data}
                                    onDataChange={operation.update}
                                    props={props}
                                />
                            </Box>
                        )}
                    </Box>
                ))}
                <Box sx={{ display: 'flex' }}>
                    <EditButton
                        operation={operation}
                        edit={{ kind: 'add' }}
                        label={translate('heating_kreis_hinzufuegen')}
                    >
                        <AddIcon />
                    </EditButton>
                    {/* The multi-pick sits beside the add: both make new circuits. */}
                    <ListButton
                        label={translate('heating_kreise_mehrfach')}
                        disabled={!operation.patchOf({ kind: 'add' })}
                        onClick={() => setPicking(true)}
                    >
                        <MultiPickIcon />
                    </ListButton>
                </Box>
                {picking && (
                    <MultiIdDialog
                        socket={props.context.socket}
                        theme={props.context.theme}
                        types={VALVE_LIST.valueTypes}
                        title={translate('heating_kreise_mehrfach_titel')}
                        onPick={ids => void pick(ids)}
                        onClose={() => setPicking(false)}
                    />
                )}
                {differs && <InfoBox text={translate('heating_kreise_verschieden')} />}
            </Box>
        </StateEditorSurface>
    );
}

export default CircuitList;
