/**
 * The field of the date format in the attribute panel: a select that never widens the panel.
 *
 * @module widgets/families/datetime/shared/DateFormatField
 * @remarks
 * The host's own select is as wide as its text. A long date widens the host's table beyond the panel,
 * which then cuts off every field of the group.
 */
import { MenuItem, Select, ThemeProvider } from '@mui/material';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { translate } from '@/core/util/translate';

/** Props of {@link DateFormatField}: the stored key, its choices and what vis-2 hands a custom field. */
interface DateFormatFieldProps {
    readonly name: string;
    /** The choices; the first one is what a missing or unknown value reads as. */
    readonly choices: readonly { readonly value: string; readonly label: string }[];
    readonly data: WidgetData;
    /** Writes a patch into every selected widget. */
    readonly onDataChange: (patch: WidgetData) => void;
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** Stands for selected widgets that differ; no choice stores it. */
const MIXED = '';

/**
 * Renders the field.
 *
 * @param fieldProps - See {@link DateFormatFieldProps}.
 * @param fieldProps.name - The stored key.
 * @param fieldProps.choices - The choices with their labels.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes a patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The field under the theme of the editor.
 */
export default function DateFormatField({
    name,
    choices,
    data,
    onDataChange,
    props,
}: DateFormatFieldProps): ReactElement {
    const stored = readSelectedWidgetDatas(data, props).map(
        one => (choices.find(({ value }) => value === one[name]) ?? choices[0]).value,
    );
    const shown = stored.every(value => value === stored[0]) ? stored[0] : MIXED;

    return (
        <ThemeProvider theme={props.context.theme}>
            <Select
                variant="standard"
                displayEmpty
                value={shown}
                renderValue={chosen =>
                    choices.find(({ value }) => value === chosen)?.label ?? translate('frame_field_mixed')
                }
                onChange={event => onDataChange({ [name]: event.target.value })}
                // As wide as the panel leaves it: a width of 0 asks the table for no room.
                sx={{ width: 0, minWidth: '100%', '& .MuiSelect-select': { p: 0 } }}
            >
                {choices.map(({ value, label }) => (
                    <MenuItem
                        key={value}
                        value={value}
                    >
                        {label}
                    </MenuItem>
                ))}
            </Select>
        </ThemeProvider>
    );
}
