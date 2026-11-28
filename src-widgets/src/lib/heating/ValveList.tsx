/**
 * The value cell of the valve list (`ventilAnzahl`): one native id field per valve with a remove
 * button, then the add button (`lib/heating/valveListFields`).
 *
 * @module lib/heating/ValveList
 * @remarks
 * Each valve's id field is rendered through vis-2's `Editor`, so it looks and picks like every id
 * field of the panel; vis-2 writes the id into all selected widgets and runs the field's own
 * `onChange` (the shared pick). `Editor` is a new function on every vis-2 render, so it is called,
 * not mounted (see `components/StateEditor/StateDetailField`), in a component keyed by the valve's
 * name.
 *
 * The buttons are vis-2's group-head buttons (`lib/heating/panelParts`). Add and remove are edits
 * of the valves' Nummernliste (`VALVE_NUMBERED_LIST`). One patch goes into every selected widget,
 * so they are locked while the selected widgets hold different valve lists — every key of every
 * valve, its object and zone reference included (the list's signature); an InfoBox says why.
 *
 * With an entry number (`zone`, the detail of a house type's list entry) the list stays the flat
 * one: it shows only the valves whose zone reference `ventil{m}Zone` is that entry, an added valve
 * gets it in the same patch, and a remove moves every later valve up — those of other entries too.
 *
 * As the circuit list of the Fußbodenheizung (`circuits`) every valve is a circuit, numbered by its
 * place (ADR-0121 Nachtrag 2026-11-28): per circuit its number, the valve pick, its label
 * `ventil{m}Bezeichnung` (a native text field through `Editor`; empty reads „Kreis m“) and its zone
 * choice („nicht belegt“ first, then the zones by `bezeichnung{n}` or „Heizzone n“; a compact MUI
 * `Select` writing `ventil{m}Zone`, `null` for „nicht belegt“), moved up and down because the order
 * is the circuit number. Add, move and remove are edits of the circuit list (`CIRCUIT_LIST`), so
 * label and zone move with their circuit. A multi-pick (`lib/heating/MultiIdDialog`) appends
 * circuits in natural id order, prefilling nothing (`lib/heating/pickedCircuits`), in one patch.
 * Every edit of the circuit list is locked while the selected widgets hold different circuits
 * (zones and labels included). The circuit list follows the vis-2 host theme
 * (`StateEditorSurface`), its menus included.
 */
import { Box, MenuItem, Select } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoveDownIcon from '@mui/icons-material/ArrowDownward';
import MoveUpIcon from '@mui/icons-material/ArrowUpward';
import DeleteIcon from '@mui/icons-material/Delete';
import MultiPickIcon from '@mui/icons-material/PlaylistAdd';
import { useLayoutEffect, useRef, useState } from 'react';
import type React from 'react';

import { InfoBox } from '../../components/controls';
import { readSelectedWidgetDatas } from '../../components/selectedWidgets';
import StateEditorSurface, { STATE_EDITOR_ROW_HEIGHT } from '../../components/StateEditor/StateEditorSurface';
import { vis2EditorOf } from '../../components/StateEditor/StateDetailField';
import optionalNumber from '../helper/optionalNumber';
import { translate } from '../translate';
import { entryName } from './entryName';
import { VALVE_LIST } from './meaningCatalog';
import { entryCountOf } from './entryListShape';
import MultiIdDialog from './MultiIdDialog';
import { numberedListCountOf, numberedListPatch, numberedListSignature } from './numberedList';
import { EditorSlot, ListButton } from './panelParts';
import { pickedCircuitsAsync } from './pickedCircuits';
import {
    CIRCUIT_LIST,
    circuitLabelKey,
    circuitZonePatch,
    VALVE_NUMBERED_LIST,
    valveIdField,
    valveKeys,
} from './valveListShape';

import type { NumberedListEdit } from './numberedList';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

/** Props of {@link ValveList}: what vis-2 hands the custom field. */
export type ValveListProps = {
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    props: RxWidgetInfoCustomComponentProperties;
    /** The entry number whose valves the list shows and adds to; none lists every valve. */
    zone?: number;
    /** Locks every edit, the valves' id fields included (the entry lists differ). */
    locked?: boolean;
    /** The circuit list of the Fußbodenheizung: label, zone choice, move and multi-pick per circuit. */
    circuits?: boolean;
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
 * @param props.zone - Its stored zone reference.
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
    // A reference beyond the zones reads as „nicht belegt“, as the widget reads it.
    const value = zone !== undefined && Number.isInteger(zone) && zone >= 1 && zone <= zones.length ? zone : '';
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
 * Renders the valve list.
 *
 * @param fieldProps See {@link ValveListProps}.
 * @param fieldProps.data The data vis-2 hands the field.
 * @param fieldProps.onDataChange Writes a patch into every selected widget.
 * @param fieldProps.props The vis-2 editor context.
 * @param fieldProps.zone The entry number whose valves the list shows; none lists every valve.
 * @param fieldProps.locked Locks every edit.
 * @param fieldProps.circuits The circuit list of the Fußbodenheizung.
 * @returns The valve rows and the add button.
 */
function ValveList({
    data,
    onDataChange,
    props,
    zone,
    locked = false,
    circuits = false,
}: ValveListProps): React.JSX.Element {
    const widgets = readSelectedWidgetDatas(data, props);
    const first = widgets[0];
    /** The list the edits work on: the circuits carry their label along. */
    const list = circuits ? CIRCUIT_LIST : VALVE_NUMBERED_LIST;
    const count = numberedListCountOf(list, first);
    const differs = new Set(widgets.map(one => numberedListSignature(list, one))).size > 1;
    const Editor = vis2EditorOf(props);
    const shown = Array.from({ length: count }, (_, i) => i + 1).filter(
        m => zone === undefined || optionalNumber(first[valveKeys(m).zone]) === zone,
    );
    /** The circuit list's element: an edit hands the focus to it. */
    const [listElement, setListElement] = useState<HTMLDivElement | null>(null);
    const [picking, setPicking] = useState(false);
    /** A multi-pick is being computed: a second one waits for it. */
    const pickRunning = useRef(false);
    const zones = circuits ? zoneNamesOf(first) : [];
    const editLocked = locked || differs;
    const removeLabel = translate('heating_ventil_entfernen');
    const addLabel = translate('heating_ventil_hinzufuegen');
    /** The valve list's element (without circuits): a remove hands the focus to a button in it. */
    const valveListRef = useRef<HTMLDivElement>(null);
    /** The place in the shown valves of the one just removed, until the focus has moved. */
    const removedAt = useRef<number | undefined>(undefined);
    // After a remove the focus goes to the following valve's remove, else the previous one's, else
    // to the add — a removed button would drop it to `<body>`, where vis-2 deletes the widget on Delete.
    useLayoutEffect(() => {
        const list = valveListRef.current;
        const index = removedAt.current;
        if (index === undefined || !list) {
            return;
        }
        removedAt.current = undefined;
        const buttons = [...list.querySelectorAll<HTMLButtonElement>('button')];
        const removes = buttons.filter(button => button.getAttribute('aria-label') === removeLabel);
        const add = buttons.find(button => button.getAttribute('aria-label') === addLabel);
        (removes[Math.min(index, removes.length - 1)] ?? add)?.focus();
    });

    /** The patch of a list edit; none while locked or refused. */
    const listPatch = (edit: NumberedListEdit): WidgetData | null =>
        editLocked ? null : numberedListPatch(list, first, edit);
    /** The patch of a valve add: in an entry's detail the new valve belongs to that entry. */
    const addInZonePatch = (): WidgetData | null => {
        const patch = listPatch({ kind: 'add' });
        if (patch && zone !== undefined) {
            patch[valveKeys(numberedListCountOf(list, patch)).zone] = zone;
        }
        return patch;
    };
    /** Writes a patch; the focus goes to the list, as a button the edit removes would drop it to `<body>`. */
    const write = (patch: WidgetData | null): void => {
        if (patch) {
            onDataChange(patch);
            listElement?.focus();
        }
    };
    const pick = async (ids: string[]): Promise<void> => {
        if (pickRunning.current) {
            return;
        }
        pickRunning.current = true;
        try {
            write((await pickedCircuitsAsync(props.context.socket, first, ids))?.patch ?? null);
        } finally {
            pickRunning.current = false;
        }
    };

    const rows = shown.map(m => (
        <Box
            key={valveKeys(m).field}
            data-circuit={circuits ? m : undefined}
            sx={circuits ? { py: 0.25, borderBottom: 1, borderColor: 'divider' } : undefined}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {circuits && (
                    <Box
                        component="span"
                        data-circuit-number=""
                        sx={{ minWidth: 20, textAlign: 'right', color: 'text.secondary' }}
                    >
                        {m}
                    </Box>
                )}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    {Editor && (
                        <EditorSlot
                            Editor={Editor}
                            field={valveIdField(m)}
                            disabled={locked || (circuits && differs) || undefined}
                        />
                    )}
                </Box>
                {circuits && (
                    <>
                        <ListButton
                            label={translate('heating_kreis_hoch', String(m))}
                            disabled={!listPatch({ kind: 'move', entry: m, to: m - 1 })}
                            onClick={() => write(listPatch({ kind: 'move', entry: m, to: m - 1 }))}
                        >
                            <MoveUpIcon />
                        </ListButton>
                        <ListButton
                            label={translate('heating_kreis_runter', String(m))}
                            disabled={!listPatch({ kind: 'move', entry: m, to: m + 1 })}
                            onClick={() => write(listPatch({ kind: 'move', entry: m, to: m + 1 }))}
                        >
                            <MoveDownIcon />
                        </ListButton>
                    </>
                )}
                <ListButton
                    label={circuits ? translate('heating_kreis_entfernen', String(m)) : removeLabel}
                    disabled={editLocked}
                    onClick={() => {
                        if (circuits) {
                            write(listPatch({ kind: 'remove', entry: m }));
                        } else {
                            const patch = listPatch({ kind: 'remove', entry: m });
                            if (patch) {
                                removedAt.current = shown.indexOf(m);
                                onDataChange(patch);
                            }
                        }
                    }}
                >
                    <DeleteIcon />
                </ListButton>
            </Box>
            {circuits && (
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
                            zone={optionalNumber(first[valveKeys(m).zone])}
                            zones={zones}
                            disabled={differs}
                            onChange={onDataChange}
                        />
                    </Box>
                </Box>
            )}
        </Box>
    ));

    if (!circuits) {
        return (
            <Box
                data-valve-list
                ref={valveListRef}
            >
                {rows}
                <ListButton
                    label={addLabel}
                    disabled={editLocked || count >= VALVE_LIST.max}
                    onClick={() => {
                        const patch = addInZonePatch();
                        if (patch) {
                            onDataChange(patch);
                        }
                    }}
                >
                    <AddIcon />
                </ListButton>
                {differs && <InfoBox text={translate('heating_ventile_verschieden')} />}
            </Box>
        );
    }

    const canAdd = !!listPatch({ kind: 'add' });
    return (
        <StateEditorSurface props={props}>
            <Box
                data-circuit-list
                ref={setListElement}
                tabIndex={-1}
                aria-label={translate('heating_heizkreise_feld')}
                sx={{ outline: 'none', '& [data-circuit]': { minHeight: STATE_EDITOR_ROW_HEIGHT } }}
            >
                {rows}
                <Box sx={{ display: 'flex' }}>
                    <ListButton
                        label={translate('heating_kreis_hinzufuegen')}
                        disabled={!canAdd}
                        onClick={() => write(listPatch({ kind: 'add' }))}
                    >
                        <AddIcon />
                    </ListButton>
                    {/* The multi-pick sits beside the add: both make new circuits. */}
                    <ListButton
                        label={translate('heating_kreise_mehrfach')}
                        disabled={!canAdd}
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

export default ValveList;
