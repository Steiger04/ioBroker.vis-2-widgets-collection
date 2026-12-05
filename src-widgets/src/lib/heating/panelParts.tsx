/**
 * Small parts the heating family's list fields in the attribute panel share: the call of vis-2's
 * `Editor`, the group-head button and the edit button of a Nummernliste.
 *
 * @module lib/heating/panelParts
 * @remarks
 * vis-2's `Editor` is a new function on every vis-2 render, so it is called, not mounted (see
 * `components/StateEditor/StateDetailField`); the caller keys the slot by the field's name. The
 * buttons copy vis-2's group-head buttons (24 × 24 small `IconButton` with a tooltip, as the
 * Zustandseditor's toolbar).
 */
import { Box, IconButton, Tooltip } from '@mui/material';
import type React from 'react';

import { ROW_FOCUS_ATTRIBUTE } from '../widgetFamily/useNumberedListOperation';

import type { Vis2Editor, Vis2EditorProps } from '../../components/StateEditor/StateDetailField';
import type { NumberedListEdit } from '../widgetFamily/numberedList';
import type { NumberedListOperation } from '../widgetFamily/useNumberedListOperation';

/** vis-2's group-head button box (`styles.groupButton`). */
const GROUP_BUTTON_SIZE = { width: 24, height: 24 } as const;

/**
 * Calls vis-2's Editor (called, not mounted).
 *
 * @param props The Editor and what it renders.
 * @param props.Editor vis-2's Editor of the current render.
 * @returns The vis-2 field element.
 */
export function EditorSlot({ Editor, ...editorProps }: Vis2EditorProps & { Editor: Vis2Editor }): React.ReactNode {
    return Editor(editorProps);
}

/**
 * One button as vis-2 draws a group-head button.
 *
 * @param props The button props.
 * @param props.label The translated tooltip and accessible name.
 * @param props.disabled The action is locked.
 * @param props.onClick Runs the action.
 * @param props.rowFocus The button is its row's focus target after a remove (`useNumberedListOperation`).
 * @param props.children The icon.
 * @returns The button with its tooltip; the span keeps the tooltip on a disabled button.
 */
export function ListButton({
    label,
    disabled,
    onClick,
    rowFocus,
    children,
}: {
    label: string;
    disabled: boolean;
    onClick: () => void;
    rowFocus?: boolean;
    children: React.ReactNode;
}): React.JSX.Element {
    return (
        <Tooltip
            title={label}
            describeChild
            slotProps={{ popper: { sx: { pointerEvents: 'none' } } }}
        >
            <Box
                component="span"
                sx={{ display: 'inline-flex' }}
            >
                <IconButton
                    aria-label={label}
                    size="small"
                    sx={GROUP_BUTTON_SIZE}
                    disabled={disabled}
                    onClick={onClick}
                    {...(rowFocus ? { [ROW_FOCUS_ATTRIBUTE]: '' } : {})}
                >
                    {children}
                </IconButton>
            </Box>
        </Tooltip>
    );
}

/**
 * The button of one edit of a Nummernliste: offered while the edit has a patch, run through the
 * list operation (lock, patch, focus and multi-pick guard in one place).
 *
 * @param props The button props.
 * @param props.operation The list's operation.
 * @param props.edit The edit.
 * @param props.label The translated tooltip and accessible name.
 * @param props.rowFocus The button is its row's focus target after a remove.
 * @param props.children The icon.
 * @returns The group-head button.
 */
export function EditButton({
    operation,
    edit,
    label,
    rowFocus,
    children,
}: {
    operation: NumberedListOperation;
    edit: NumberedListEdit;
    label: string;
    rowFocus?: boolean;
    children: React.ReactNode;
}): React.JSX.Element {
    return (
        <ListButton
            label={label}
            disabled={!operation.patchOf(edit)}
            onClick={() => operation.run(edit)}
            rowFocus={rowFocus}
        >
            {children}
        </ListButton>
    );
}
