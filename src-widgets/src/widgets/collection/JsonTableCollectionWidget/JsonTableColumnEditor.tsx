/**
 * Custom attribute trigger for the JsonTable column configuration modal.
 *
 * @module widgets/collection/JsonTableCollectionWidget/JsonTableColumnEditor
 * @remarks
 * Registered as a `type: 'custom'` field in the vis-2 property editor.
 * Renders a button that opens the full column configuration modal dialog.
 * The modal provides a split-panel editor with column list, formatting,
 * conditional styling, and analysis metadata.
 *
 * Signature matches the vis-2 custom component contract:
 * `(field, data, onDataChange, props) => JSX.Element`
 */

import { Box, Button, Typography } from '@mui/material';
import { Settings as SettingsIcon } from '@mui/icons-material';
import { useCallback, useMemo, useState } from 'react';
import type React from 'react';

import Generic from '@/core/widget/Generic';
import { readFirstSelectedWidget, selectionKey } from '@/core/fields/selectedWidgets';
import useCollectionTheme from '@/core/theme/useCollectionTheme';
import JsonTableColumnEditorModal from './components/JsonTableColumnEditorModal';
import { encodeBlob } from '@/core/util/encoding';
import { parseColumnConfig } from './utils/columnConfig';
import type { ColumnConfigEntry } from './types';
import type { CellColorInheritance } from './utils/cellColors';

import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    VisTheme,
    WidgetData,
} from '@iobroker/types-vis-2';

/**
 * Custom editor component for configuring JSON table columns.
 *
 * Renders a compact button that opens the column configuration modal.
 * Displays a summary of visible/total columns underneath the button.
 *
 * @param field - vis-2 field definition (expects `name` property).
 * @param data - Current widget data map.
 * @param onDataChange - Callback invoked with partial data updates.
 * @param props - vis-2 custom component properties (socket, theme, etc.).
 * @returns Trigger button with summary and modal dialog.
 */
function JsonTableColumnEditor(
    field: RxWidgetInfoAttributesField,
    data: WidgetData,
    onDataChange: (newData: WidgetData) => void,
    props: RxWidgetInfoCustomComponentProperties,
): React.JSX.Element {
    const fieldName = field.name || 'columnConfig';
    const theme: VisTheme = props.context.theme;
    // The table renders under the Collection theme and the widget's vis-2 CSS `color`; the
    // colour rows of the editors show what its cells inherit from them (pattern ContractColorField).
    const collectionTheme = useCollectionTheme(props.context.socket, theme);
    const styleColor = useMemo(() => readFirstSelectedWidget(data, props).style, [data, props]);
    const inheritance = useMemo<CellColorInheritance>(
        () => ({ theme: collectionTheme, styleColor }),
        [collectionTheme, styleColor],
    );

    const [modalOpen, setModalOpen] = useState(false);

    // Parse current column config from widget data
    const columns = useMemo(() => parseColumnConfig(data[fieldName]), [data, fieldName]);

    // Summary counts
    const visibleCount = columns.filter(c => c.visible).length;
    const totalCount = columns.length;
    const hasFormatting = columns.some(c => c.format);
    const hasStyling = columns.some(c => c.cellStyle && c.cellStyle.length > 0);

    // Persist updated columns to widget data as the shared `b64:` blob (UTF-8 safe), which
    // vis-2's extractBinding cannot mistake for a binding
    const handleSave = useCallback(
        (updatedColumns: ColumnConfigEntry[]) => {
            onDataChange({ [fieldName]: encodeBlob(JSON.stringify(updatedColumns)) });
        },
        [fieldName, onDataChange],
    );

    // Handle modal open with proper focus management
    const handleOpenModal = useCallback(() => {
        setModalOpen(true);
    }, []);

    // Handle modal close with proper state reset
    const handleCloseModal = useCallback(() => {
        setModalOpen(false);
    }, []);

    return (
        <Box sx={{ mt: 1, width: '100%' }}>
            {/* Open modal button */}
            <Button
                variant="outlined"
                startIcon={<SettingsIcon />}
                onClick={handleOpenModal}
                fullWidth
                sx={{ textTransform: 'none' }}
                aria-label={Generic.t('json_table_configure_columns')}
                aria-haspopup="dialog"
            >
                {Generic.t('json_table_configure_columns')}
            </Button>

            {/* Summary below button - live region for screen readers */}
            {totalCount > 0 && (
                <Typography
                    variant="caption"
                    color="primary"
                    sx={{ mt: 0.5, display: 'block' }}
                    aria-live="polite"
                >
                    {visibleCount} / {totalCount} {Generic.t('json_table_columns_visible')}
                    {hasFormatting && ` · ${Generic.t('json_table_has_formatting')}`}
                    {hasStyling && ` · ${Generic.t('json_table_has_styling')}`}
                </Typography>
            )}

            {/* Column editor modal — provides its own ThemeProvider */}
            <JsonTableColumnEditorModal
                open={modalOpen}
                onClose={handleCloseModal}
                columns={columns}
                onSave={handleSave}
                theme={theme}
                data={data}
                socket={props.context.socket}
                inheritance={inheritance}
                draftKey={`json-table ${selectionKey(props)} ${fieldName}`}
            />
        </Box>
    );
}

export default JsonTableColumnEditor;
