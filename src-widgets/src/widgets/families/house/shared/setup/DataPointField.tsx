/**
 * The choice of a data point that may be left out: its caption, the data point, and the buttons to choose it and to take
 * it out.
 *
 * @module widgets/families/house/shared/setup/DataPointField
 */
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import ManageSearch from '@mui/icons-material/ManageSearch';
import { Box, IconButton, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useState, type ReactElement, type ReactNode } from 'react';

import { FieldLabel, InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import DataPointBrowser from './DataPointBrowser';

/** Props of {@link DataPointField}. */
export interface DataPointFieldProps {
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    readonly label: string;
    /** The data point; none while it is left out. */
    readonly oid: string | undefined;
    /** What happens without it. */
    readonly without: string;
    /** What keeps the chosen one from counting. */
    readonly warning?: string;
    readonly onChoose: (oid: string, common: ioBroker.StateCommon | undefined) => void;
    readonly onRemove: () => void;
    /** What else there is to set of the chosen one. */
    readonly children?: ReactNode;
}

/**
 * The field.
 *
 * @param props - Component props, see {@link DataPointFieldProps}.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.label - The caption.
 * @param props.oid - The data point.
 * @param props.without - What happens without it.
 * @param props.warning - What keeps it from counting.
 * @param props.onChoose - Takes another data point.
 * @param props.onRemove - Takes it out.
 * @param props.children - What else there is to set.
 * @returns The field.
 */
export default function DataPointField({
    connection,
    theme,
    label,
    oid,
    without,
    warning,
    onChoose,
    onRemove,
    children,
}: DataPointFieldProps): ReactElement {
    const [choosing, setChoosing] = useState(false);
    const title = translate('house_setup_choose_for', label);
    return (
        <Box
            role="group"
            aria-label={label}
        >
            <FieldLabel>{label}</FieldLabel>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Typography
                    variant="body2"
                    noWrap
                    title={oid}
                    color={oid ? undefined : 'textSecondary'}
                    sx={{ flex: 1, minWidth: 0 }}
                >
                    {oid ?? translate('house_setup_no_data_point')}
                </Typography>
                <IconButton
                    size="small"
                    onClick={() => setChoosing(true)}
                    aria-label={title}
                    title={translate('house_setup_choose')}
                >
                    <ManageSearch fontSize="small" />
                </IconButton>
                {oid !== undefined && (
                    <IconButton
                        size="small"
                        onClick={onRemove}
                        aria-label={translate('house_setup_remove_data_point', label)}
                        title={translate('house_setup_remove')}
                    >
                        <DeleteOutlined fontSize="small" />
                    </IconButton>
                )}
            </Box>
            {oid === undefined ? <InfoBox text={without} /> : <Box sx={{ mt: 0.5 }}>{children}</Box>}
            {oid !== undefined && warning !== undefined && (
                <InfoBox
                    tone="warning"
                    text={warning}
                />
            )}
            {choosing && (
                <DataPointBrowser
                    connection={connection}
                    theme={theme}
                    oid={oid ?? ''}
                    title={title}
                    onClose={() => setChoosing(false)}
                    onChoose={onChoose}
                />
            )}
        </Box>
    );
}
