/**
 * The field of an Ort's name in the attribute panel: a text with the name the Ort goes by as its placeholder.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/PlaceNameField
 * @remarks
 * Left empty, an Ort is named after the city of its zone (`widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeName`); the placeholder says which, so
 * nobody has to type „Tokyo“ for `Asia/Tokyo`. It stores what was typed when the field is left or Enter is pressed —
 * one step of the editor's history, not one per key — and an emptied name as none.
 */
import { TextField, ThemeProvider } from '@mui/material';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';
import { useState, type ReactElement } from 'react';

import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { translate } from '@/core/util/translate';

/** Props of {@link PlaceNameField}: the stored key and what vis-2 hands a custom field. */
interface PlaceNameFieldProps {
    readonly name: string;
    readonly data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    readonly props: RxWidgetInfoCustomComponentProperties;
    /** The name the Ort goes by while its own is empty, by the stored data of the selected widgets. */
    readonly effective: (selected: readonly WidgetData[]) => string;
}

/**
 * Renders the field.
 *
 * @param fieldProps - See {@link PlaceNameFieldProps}.
 * @param fieldProps.name - The stored key.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes a patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @param fieldProps.effective - The name the Ort goes by while its own is empty.
 * @returns The field under the theme of the editor.
 */
export default function PlaceNameField({
    name,
    data,
    onDataChange,
    props,
    effective,
}: PlaceNameFieldProps): ReactElement {
    const selected = readSelectedWidgetDatas(data, props);
    const stored = selected.map(one => String(one[name] ?? ''));
    const differ = stored.some(text => text !== stored[0]);
    const shown = differ ? '' : stored[0];
    // What is typed, while the field has the focus.
    const [typed, setTyped] = useState<string | undefined>(undefined);

    /** Stores what was typed, if it changed. */
    const store = (): void => {
        if (typed !== undefined && typed !== shown) {
            onDataChange({ [name]: typed.trim() ? typed : null });
        }
        setTyped(undefined);
    };

    return (
        <ThemeProvider theme={props.context.theme}>
            <TextField
                variant="standard"
                fullWidth
                size="small"
                value={typed ?? shown}
                placeholder={differ ? translate('frame_field_mixed') : effective(selected)}
                onChange={event => setTyped(event.target.value)}
                onBlur={store}
                onKeyDown={event => {
                    if (event.key === 'Enter') {
                        store();
                    }
                }}
                slotProps={{ htmlInput: { 'data-place-name': name } }}
            />
        </ThemeProvider>
    );
}
