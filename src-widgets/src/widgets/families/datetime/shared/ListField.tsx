/**
 * The value cell of a date-and-time list (entries, places): the edits as group-head buttons, then
 * every entry as one selectable row of two lines (ADR-0121, the list editor of the Raumübersicht
 * without its multi-pick).
 *
 * @module widgets/families/datetime/shared/ListField
 * @remarks
 * - **Edits:** add, clone, remove, up, down — each exactly one patch of the numbered list, through
 *   the list operation (`widgets/families/shared/useNumberedListOperation`: lock, patch, focus); the
 *   selection follows the edit. vis-2 turns the patch into one history step.
 * - **Rows:** the order of the rows is the order of the entries. Each row shows the entry's number,
 *   then the two lines the type gives (`rowText`); the lower one is cut at its start where the type
 *   says so (a data point id keeps its end).
 * - **Selection:** a click or ↑/↓ on the focused list changes only the shared selection
 *   (`widgets/families/shared/entrySelection`) — no `onDataChange`, so vis-2 does not recalculate; the
 *   detail hulls below follow.
 * - **Multi-selection:** one patch goes into every selected widget, so every edit is locked while
 *   the selected widgets hold different lists; an InfoBox says why.
 *
 * Editor chrome: the vis-2 host theme and its type size (`StateEditorSurface`).
 */
import { Box } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoveDownIcon from '@mui/icons-material/ArrowDownward';
import MoveUpIcon from '@mui/icons-material/ArrowUpward';
import CloneIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import { useLayoutEffect, useRef } from 'react';
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import StateEditorSurface from '@/core/fields/StateEditor/StateEditorSurface';
import { translate } from '@/core/util/translate';
import { numberedListSelectionAfter } from '@/widgets/families/shared/numberedList';
import { EditButton } from '@/widgets/families/shared/panelParts';
import { useEntryList } from '@/widgets/families/shared/useEntryList';
import { useNumberedListOperation } from '@/widgets/families/shared/useNumberedListOperation';

import type { NumberedListEdit } from '@/widgets/families/shared/numberedList';
import type { FamilyList } from './listFields';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

/** The list shows this many rows and scrolls beyond. */
const VISIBLE_ROWS = 6;

/** The height of a row of two lines, in px. */
export const LIST_ROW_HEIGHT = 40;

/** A text that ends in an ellipsis where it does not fit. */
const ONE_LINE = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 } as const;

/** Props of {@link ListField}. */
export interface ListFieldProps {
    /** The type's list. */
    readonly family: FamilyList;
    /** The data vis-2 hands the field (`commonValues` under a multi-selection). */
    readonly data: WidgetData;
    /** Writes one patch into every selected widget. */
    readonly onDataChange: (patch: WidgetData) => void;
    /** The vis-2 editor context. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/**
 * Renders the list of a date-and-time type.
 *
 * @param fieldProps - See {@link ListFieldProps}.
 * @param fieldProps.family - The type's list.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes one patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The buttons, the rows and, under different lists, the InfoBox.
 */
function ListField({ family, data, onDataChange, props }: ListFieldProps): React.JSX.Element {
    const { list, rowText } = family;
    const { widgets, first, count, selected, select } = useEntryList({ list, data, props });
    const listRef = useRef<HTMLDivElement>(null);
    const operation = useNumberedListOperation({
        list,
        widgets,
        onDataChange,
        listRef,
        // The selection follows the edit.
        onEdited: (edit, patch) => select(numberedListSelectionAfter(list, edit, patch)),
    });
    // Keeps the selected entry in view (an added entry is the last one); rows are one row height.
    useLayoutEffect(() => {
        const element = listRef.current;
        if (!element || selected < 1) {
            return;
        }
        const top = (selected - 1) * LIST_ROW_HEIGHT;
        const bottom = top + LIST_ROW_HEIGHT;
        if (top < element.scrollTop) {
            element.scrollTop = top;
        } else if (bottom > element.scrollTop + element.clientHeight) {
            element.scrollTop = bottom - element.clientHeight;
        }
    }, [selected, count]);

    const onKeyDown = (event: React.KeyboardEvent): void => {
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (step && selected + step >= 1 && selected + step <= count) {
            event.preventDefault();
            select(selected + step);
        }
    };
    const buttons: [string, NumberedListEdit, React.ReactNode][] = [
        ['datetime_liste_hinzufuegen', { kind: 'add' }, <AddIcon key="add" />],
        ['datetime_liste_klonen', { kind: 'clone', entry: selected }, <CloneIcon key="clone" />],
        ['datetime_liste_loeschen', { kind: 'remove', entry: selected }, <DeleteIcon key="remove" />],
        ['datetime_liste_hoch', { kind: 'move', entry: selected, to: selected - 1 }, <MoveUpIcon key="up" />],
        ['datetime_liste_runter', { kind: 'move', entry: selected, to: selected + 1 }, <MoveDownIcon key="down" />],
    ];
    const rowId = (entry: number): string => `datetime-${list.counter}-${entry}`;

    return (
        <StateEditorSurface props={props}>
            <Box data-entry-list>
                <Box sx={{ display: 'flex' }}>
                    {buttons.map(([label, edit, icon]) => (
                        <EditButton
                            key={label}
                            operation={operation}
                            edit={edit}
                            label={translate(label)}
                        >
                            {icon}
                        </EditButton>
                    ))}
                </Box>
                {count > 0 && (
                    <Box
                        ref={listRef}
                        role="listbox"
                        aria-label={translate(family.counter.label)}
                        aria-activedescendant={selected > 0 ? rowId(selected) : undefined}
                        tabIndex={0}
                        onKeyDown={onKeyDown}
                        sx={{
                            maxHeight: VISIBLE_ROWS * LIST_ROW_HEIGHT,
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
                            const { top, below, belowCut } = rowText(entry, first, widgets);
                            const cutAtStart = belowCut === 'start';
                            return (
                                <Box
                                    key={entry}
                                    id={rowId(entry)}
                                    role="option"
                                    aria-selected={isSelected}
                                    data-entry={entry}
                                    onClick={() => select(entry)}
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: '24px minmax(0, 1fr)',
                                        gridTemplateRows: '1fr 1fr',
                                        alignItems: 'center',
                                        columnGap: 0.75,
                                        height: LIST_ROW_HEIGHT,
                                        py: 0.25,
                                        pr: 0.5,
                                        boxSizing: 'border-box',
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
                                        data-row-top
                                        sx={ONE_LINE}
                                    >
                                        {top}
                                    </Box>
                                    <Box
                                        component="span"
                                        data-row-below
                                        sx={{
                                            ...ONE_LINE,
                                            gridColumn: 2,
                                            fontSize: '90%',
                                            color: 'text.secondary',
                                            // The start gives way, the end stays: the ellipsis at the left.
                                            ...(cutAtStart ? { direction: 'rtl', textAlign: 'left' } : {}),
                                        }}
                                    >
                                        {cutAtStart ? <bdi>{below}</bdi> : below}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                )}
                {operation.differs && <InfoBox text={translate('datetime_liste_verschieden')} />}
            </Box>
        </StateEditorSurface>
    );
}

export default ListField;
