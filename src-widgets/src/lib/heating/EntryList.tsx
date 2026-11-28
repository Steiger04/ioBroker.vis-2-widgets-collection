/**
 * The value cell of a house type's entry list (`eintragAnzahl`): the edits as group-head buttons,
 * then every entry as one selectable row (ADR-0121 Nachtrag 2026-11-28, the Zustandseditor
 * pattern of ADR-0104).
 *
 * @module lib/heating/EntryList
 * @remarks
 * - **Edits:** add, multi-pick, clone, remove, up, down — each exactly one patch of the numbered
 *   list (`lib/heating/numberedList`), computed from the first selected widget; the selection
 *   follows the edit. vis-2 turns the patch into one history step.
 * - **Multi-pick:** an own ID dialog with multi-select (`lib/heating/MultiIdDialog`, states of the
 *   main Bedeutung's value types); every picked id becomes a prefilled entry at the end, in natural
 *   id order, all in one patch (`lib/heating/pickedEntries`). The candidates a prefill left open are
 *   recorded per entry, so the entry's detail names them. Cancel writes nothing.
 * - **Selection:** a click or ↑/↓ on the focused list changes only the shared selection
 *   (`lib/heating/entrySelection`) — no `onDataChange`, so vis-2 does not recalculate; the detail
 *   fields below follow. Every edit hands the focus back to the list: vis-2 deletes the selected
 *   widget on Delete while the focus is on `<body>`, where a button the edit disables drops it.
 * - **Multi-selection:** one patch goes into every selected widget, so every edit is locked while
 *   the selected widgets hold different lists; an InfoBox says why.
 * - **Valves without a zone** (where the entries own the valves, the Raumübersicht): below the list
 *   the valves no entry shows any more, to be removed (`lib/heating/UnassignedValves`).
 *
 * Editor chrome: the vis-2 host theme and its type size (`StateEditorSurface`).
 */
import { Box } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MultiPickIcon from '@mui/icons-material/PlaylistAdd';
import MoveDownIcon from '@mui/icons-material/ArrowDownward';
import MoveUpIcon from '@mui/icons-material/ArrowUpward';
import CloneIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import { useLayoutEffect, useRef, useState } from 'react';
import type React from 'react';

import { InfoBox } from '../../components/controls';
import StateEditorSurface, { STATE_EDITOR_ROW_HEIGHT } from '../../components/StateEditor/StateEditorSurface';
import { translate } from '../translate';
import { headerKeys, MEANINGS, meaningKeys } from './meaningCatalog';
import MultiIdDialog from './MultiIdDialog';
import {
    numberedListCountOf,
    numberedListOrderAfter,
    numberedListPatch,
    numberedListSelectionAfter,
} from './numberedList';
import { ListButton } from './panelParts';
import { pickedEntriesAsync } from './pickedEntries';
import { recordOpenCandidates, renumberOpenCandidates } from './prefillCandidates';
import UnassignedValves from './UnassignedValves';
import { useEntryList } from './useEntryList';

import type { NumberedListEdit } from './numberedList';
import type { EntryListFieldProps } from './useEntryList';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The list shows this many rows and scrolls beyond. */
const VISIBLE_ROWS = 8;

/**
 * The name of an entry as the list shows it: its Bezeichnung, else the unnamed label with its
 * number.
 */
const entryName = (data: WidgetData, entry: number, unnamedLabel: string): string => {
    const name = data[headerKeys(entry).name];
    return typeof name === 'string' && name ? name : translate(unnamedLabel, String(entry));
};

/**
 * Renders the entry list.
 *
 * @param fieldProps - See {@link EntryListFieldProps}.
 * @returns The buttons, the entries and, under different lists, the InfoBox.
 */
function EntryList(fieldProps: EntryListFieldProps): React.JSX.Element {
    const { spec, onDataChange, props } = fieldProps;
    const { widgets, first, count, selected, select, differs } = useEntryList(fieldProps);
    const listRef = useRef<HTMLDivElement>(null);
    const [picking, setPicking] = useState(false);
    /** A multi-pick is being computed: a second one waits for it. */
    const pickRunning = useRef(false);
    // Keeps the selected entry in view (an added entry is the last one); rows are one row height.
    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list || selected < 1) {
            return;
        }
        const top = (selected - 1) * STATE_EDITOR_ROW_HEIGHT;
        const bottom = top + STATE_EDITOR_ROW_HEIGHT;
        if (top < list.scrollTop) {
            list.scrollTop = top;
        } else if (bottom > list.scrollTop + list.clientHeight) {
            list.scrollTop = bottom - list.clientHeight;
        }
    }, [selected, count]);

    /** Whether an edit is offered: lists agree and the edit has a patch. */
    const patchOf = (edit: NumberedListEdit): WidgetData | null =>
        differs ? null : numberedListPatch(spec.list, first, edit);
    const run = (edit: NumberedListEdit): void => {
        const patch = patchOf(edit);
        const order = numberedListOrderAfter(spec.list, first, edit);
        if (!patch || !order) {
            return;
        }
        // The prefill's candidates are keyed by the main field's number: they follow their entry.
        renumberOpenCandidates(
            entry => meaningKeys(spec.subset.main, entry).field,
            order,
            numberedListCountOf(spec.list, first),
        );
        onDataChange(patch);
        select(numberedListSelectionAfter(spec.list, edit, patch));
        listRef.current?.focus();
    };
    /** Whether the multi-pick is offered: lists agree and the list has room. */
    const canPick = !differs && !!numberedListPatch(spec.list, first, { kind: 'add' });
    const pick = async (ids: string[]): Promise<void> => {
        if (pickRunning.current) {
            return;
        }
        pickRunning.current = true;
        try {
            const picked = await pickedEntriesAsync(props.context.socket, spec.subset, spec.list, first, ids);
            if (!picked) {
                return;
            }
            for (const { mainField, mainId, open } of picked.candidates) {
                recordOpenCandidates(mainField, mainId, open);
            }
            onDataChange(picked.patch);
            select(picked.first);
            listRef.current?.focus();
        } finally {
            pickRunning.current = false;
        }
    };
    const onKeyDown = (event: React.KeyboardEvent): void => {
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (step && selected + step >= 1 && selected + step <= count) {
            event.preventDefault();
            select(selected + step);
        }
    };
    const buttons: [string, NumberedListEdit, React.ReactNode][] = [
        ['heating_eintrag_hinzufuegen', { kind: 'add' }, <AddIcon key="add" />],
        ['heating_eintrag_klonen', { kind: 'clone', entry: selected }, <CloneIcon key="clone" />],
        ['heating_eintrag_entfernen', { kind: 'remove', entry: selected }, <DeleteIcon key="remove" />],
        ['heating_eintrag_hoch', { kind: 'move', entry: selected, to: selected - 1 }, <MoveUpIcon key="up" />],
        ['heating_eintrag_runter', { kind: 'move', entry: selected, to: selected + 1 }, <MoveDownIcon key="down" />],
    ];

    return (
        <StateEditorSurface props={props}>
            <Box data-entry-list>
                <Box sx={{ display: 'flex' }}>
                    {buttons.map(([label, edit, icon]) => [
                        <ListButton
                            key={label}
                            label={translate(label)}
                            disabled={!patchOf(edit)}
                            onClick={() => run(edit)}
                        >
                            {icon}
                        </ListButton>,
                        // The multi-pick sits beside the add: both make new entries.
                        edit.kind === 'add' && (
                            <ListButton
                                key="heating_eintraege_mehrfach"
                                label={translate('heating_eintraege_mehrfach')}
                                disabled={!canPick}
                                onClick={() => setPicking(true)}
                            >
                                <MultiPickIcon />
                            </ListButton>
                        ),
                    ])}
                </Box>
                {picking && (
                    <MultiIdDialog
                        socket={props.context.socket}
                        theme={props.context.theme}
                        types={MEANINGS[spec.subset.main].valueTypes}
                        title={translate('heating_eintraege_mehrfach_titel')}
                        onPick={ids => void pick(ids)}
                        onClose={() => setPicking(false)}
                    />
                )}
                {count > 0 && (
                    <Box
                        ref={listRef}
                        role="listbox"
                        aria-label={translate('heating_eintraege')}
                        aria-activedescendant={selected > 0 ? `heating-entry-${selected}` : undefined}
                        tabIndex={0}
                        onKeyDown={onKeyDown}
                        sx={{
                            maxHeight: VISIBLE_ROWS * STATE_EDITOR_ROW_HEIGHT,
                            overflowY: 'auto',
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 1,
                            outline: 'none',
                            '&:focus-visible': { borderColor: 'primary.main' },
                        }}
                    >
                        {Array.from({ length: count }, (_, i) => {
                            const entry = i + 1;
                            const isSelected = entry === selected;
                            return (
                                <Box
                                    key={entry}
                                    id={`heating-entry-${entry}`}
                                    role="option"
                                    aria-selected={isSelected}
                                    data-entry={entry}
                                    onClick={() => select(entry)}
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: '24px minmax(0, 1fr)',
                                        alignItems: 'center',
                                        columnGap: 0.75,
                                        height: STATE_EDITOR_ROW_HEIGHT,
                                        pr: 0.5,
                                        cursor: 'pointer',
                                        borderLeft: 2,
                                        borderLeftColor: isSelected ? 'primary.main' : 'transparent',
                                        bgcolor: isSelected ? 'action.selected' : undefined,
                                        '&:hover': { bgcolor: isSelected ? 'action.selected' : 'action.hover' },
                                    }}
                                >
                                    <Box
                                        component="span"
                                        sx={{ textAlign: 'right', color: 'text.secondary' }}
                                    >
                                        {entry}
                                    </Box>
                                    <Box
                                        component="span"
                                        sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                    >
                                        {entryName(first, entry, spec.unnamedLabel)}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                )}
                {differs && <InfoBox text={translate('heating_eintraege_verschieden')} />}
                {spec.valves && (
                    <UnassignedValves
                        widgets={widgets}
                        entries={count}
                        locked={differs}
                        onDataChange={onDataChange}
                        onEmptied={() => listRef.current?.focus()}
                    />
                )}
            </Box>
        </StateEditorSurface>
    );
}

export default EntryList;
