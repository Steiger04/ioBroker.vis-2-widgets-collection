/**
 * A text field of „Haus einrichten“: the caption above it, as everywhere in the configurators, and the caption as
 * its name for a screen reader.
 *
 * @module widgets/families/house/shared/setup/SetupField
 */
import { Box, MenuItem, TextField } from '@mui/material';
import type { ReactElement, Ref } from 'react';

import { FieldLabel } from '@/core/ui/controls';

/** Props of {@link SetupField}. */
export interface SetupFieldProps {
    readonly label: string;
    readonly value: string;
    readonly onChange: (value: string) => void;
    /** What stands there once the field is left empty. */
    readonly standard?: string;
    /** The values to choose from with their names; without them it takes free text. */
    readonly options?: readonly (readonly [value: string, name: string])[];
    /** Reaches the input itself, for the focus. */
    readonly inputRef?: Ref<HTMLInputElement>;
}

/**
 * A field with its caption.
 *
 * @param props - Component props, see {@link SetupFieldProps}.
 * @param props.label - The caption.
 * @param props.value - The value.
 * @param props.onChange - Takes the new value.
 * @param props.standard - What an empty field is filled with when it is left.
 * @param props.options - The values to choose from.
 * @param props.inputRef - Reaches the input itself.
 * @returns The field.
 */
export default function SetupField({
    label,
    value,
    onChange,
    standard,
    options,
    inputRef,
}: SetupFieldProps): ReactElement {
    return (
        <Box>
            <FieldLabel>{label}</FieldLabel>
            <TextField
                size="small"
                fullWidth
                select={options !== undefined}
                value={value}
                inputRef={inputRef}
                onChange={event => onChange(event.target.value)}
                onBlur={() => standard !== undefined && !value.trim() && onChange(standard)}
                slotProps={
                    options
                        ? { select: { SelectDisplayProps: { 'aria-label': label } } }
                        : { htmlInput: { 'aria-label': label } }
                }
            >
                {options?.map(([option, name]) => (
                    <MenuItem
                        key={option}
                        value={option}
                    >
                        {name}
                    </MenuItem>
                ))}
            </TextField>
        </Box>
    );
}
