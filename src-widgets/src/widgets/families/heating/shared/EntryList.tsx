/**
 * The value cell of a house type's entry list (`eintragAnzahl`): the edits as group-head buttons,
 * then every entry as one selectable row (ADR-0121 Nachtrag 2026-11-28, the Zustandseditor
 * pattern of ADR-0104).
 *
 * @module widgets/families/heating/shared/EntryList
 * @remarks
 * - **Edits:** add, multi-pick, clone, remove, up, down — each exactly one patch of the numbered
 *   list, through the list operation (`widgets/families/shared/useNumberedListOperation`: lock, patch, focus,
 *   multi-pick guard); the selection follows the edit. vis-2 turns the patch into one history step.
 * - **Multi-pick:** an own ID dialog with multi-select (`widgets/families/heating/shared/MultiIdDialog`, states of the
 *   main Bedeutung's value types); every picked id becomes a prefilled entry at the end, in natural
 *   id order, all in one patch (`widgets/families/heating/shared/pickedEntries`). The candidates a prefill left open are
 *   recorded per picked device, so the detail of every entry holding it names them. Cancel writes
 *   nothing.
 * - **Selection:** a click or ↑/↓ on the focused list changes only the shared selection
 *   (`widgets/families/shared/entrySelection`) — no `onDataChange`, so vis-2 does not recalculate; the detail
 *   fields below follow. Every edit hands the focus back to the list: vis-2 deletes the selected
 *   widget on Delete while the focus is on `<body>`, where a button the edit disables drops it.
 * - **Multi-selection:** one patch goes into every selected widget, so every edit is locked while
 *   the selected widgets hold different lists; an InfoBox says why.
 * - **Valves without a zone** (where the entries own the valves, the Raumübersicht): below the list
 *   the valve list filtered to „ohne Zone“ — the valves no entry shows any more, to be removed
 *   (`widgets/families/heating/shared/ValveList`); when the last one goes, the focus comes back to the list.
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

import { InfoBox } from '@/core/ui/controls';
import StateEditorSurface, { STATE_EDITOR_ROW_HEIGHT } from '@/core/fields/StateEditor/StateEditorSurface';
import { translate } from '@/core/util/translate';
import { entryName } from './entryName';
import { MEANINGS } from './meaningCatalog';
import MultiIdDialog from './MultiIdDialog';
import { numberedListSelectionAfter } from '@/widgets/families/shared/numberedList';
import { EditButton, ListButton } from '@/widgets/families/shared/panelParts';
import { pickedEntriesAsync } from './pickedEntries';
import { recordOpenCandidates } from './prefillCandidates';
import { useEntryList } from '@/widgets/families/shared/useEntryList';
import { useNumberedListOperation } from '@/widgets/families/shared/useNumberedListOperation';
import ValveList from './ValveList';

import type { NumberedListEdit } from '@/widgets/families/shared/numberedList';
import type { EntryListFieldProps } from './entryListShape';

/** The list shows this many rows and scrolls beyond. */
const VISIBLE_ROWS = 8;

/**
 * Renders the entry list.
 *
 * @param fieldProps - See {@link EntryListFieldProps}.
 * @returns The buttons, the entries and, under different lists, the InfoBox.
 */
function EntryList(fieldProps: EntryListFieldProps): React.JSX.Element {
    const { spec, data, onDataChange, props } = fieldProps;
    const { widgets, first, count, selected, select } = useEntryList({ list: spec.list, data, props });
    const listRef = useRef<HTMLDivElement>(null);
    const operation = useNumberedListOperation({
        list: spec.list,
        widgets,
        onDataChange,
        listRef,
        // The selection follows the edit.
        onEdited: (edit, patch) => select(numberedListSelectionAfter(spec.list, edit, patch)),
    });
    const { differs } = operation;
    const [picking, setPicking] = useState(false);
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

    const pick = (ids: string[]): Promise<void> =>
        operation.pick(async () => {
            const picked = await pickedEntriesAsync(props.context.socket, spec.subset, spec.list, first, ids);
            if (!picked) {
                return;
            }
            for (const { main, mainId, open } of picked.candidates) {
                recordOpenCandidates(main, mainId, open);
            }
            operation.write(picked.patch);
            select(picked.first);
        });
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
                        <EditButton
                            key={label}
                            operation={operation}
                            edit={edit}
                            label={translate(label)}
                        >
                            {icon}
                        </EditButton>,
                        // The multi-pick sits beside the add: both make new entries.
                        edit.kind === 'add' && (
                            <ListButton
                                key="heating_eintraege_mehrfach"
                                label={translate('heating_eintraege_mehrfach')}
                                disabled={!operation.patchOf({ kind: 'add' })}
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
                        aria-label={translate(spec.listLabel)}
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
                                        {entryName(first, entry, spec.defaultName)}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                )}
                {differs && <InfoBox text={translate('heating_eintraege_verschieden')} />}
                {spec.valves && (
                    <ValveList
                        data={data}
                        onDataChange={onDataChange}
                        props={props}
                        filter="unassigned"
                        locked={differs}
                        onEmptied={() => listRef.current?.focus()}
                    />
                )}
            </Box>
        </StateEditorSurface>
    );
}

export default EntryList;
