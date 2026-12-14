/**
 * The field of a time zone in the attribute panel: a search over all zones of the browser.
 *
 * @module widgets/families/datetime/shared/TimeZoneField
 * @remarks
 * It stores whole names alone, and nothing while one types: half a name is no zone, and the widget would
 * lose its time. A bound zone has the host's own binding input instead of this field. What holds while it is
 * empty it is told (`widgets/families/datetime/shared/zoneFields`): the device's zone for the widget, the widget's for an Ort.
 */
import { Autocomplete, TextField, ThemeProvider, createFilterOptions } from '@mui/material';
import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { translate } from '@/core/util/translate';
import { isZone, namesOfZone, zoneNames } from './zones';

/** Props of {@link TimeZoneField}: the stored key and what vis-2 hands a custom field. */
interface TimeZoneFieldProps {
    readonly name: string;
    readonly data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    readonly props: RxWidgetInfoCustomComponentProperties;
    /** What it says while it is empty, by the stored data of the selected widgets. */
    readonly empty: (selected: readonly WidgetData[]) => string;
}

/** Finds „New York“ in „America/New_York“, and „Kyiv“ in „Europe/Kiev“. */
const filterOptions = createFilterOptions<string>({
    stringify: zone =>
        namesOfZone(zone)
            .flatMap(name => [name, name.replaceAll('_', ' ')])
            .join(' '),
});

/**
 * Renders the field.
 *
 * @param fieldProps - See {@link TimeZoneFieldProps}.
 * @param fieldProps.name - The stored key.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes a patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @param fieldProps.empty - What it says while it is empty.
 * @returns The field under the theme of the editor.
 */
export default function TimeZoneField({ name, data, onDataChange, props, empty }: TimeZoneFieldProps): ReactElement {
    const zones = zoneNames();
    const selected = readSelectedWidgetDatas(data, props);
    const stored = selected.map(one => String(one[name] ?? ''));
    const differ = stored.some(zone => zone !== stored[0]);
    const shown = differ ? '' : stored[0];
    const holds = differ ? translate('frame_field_mixed') : empty(selected);

    /** Stores what was chosen or typed, if it is a whole name or none. */
    const store = (text: string): void => {
        const isTyped = (name: string): boolean => name.toLowerCase() === text.toLowerCase();
        const zone = zones ? zones.find(one => namesOfZone(one).some(isTyped)) : isZone(text) && text;
        if (text !== shown && (zone || !text)) {
            onDataChange({ [name]: zone || null });
        }
    };

    return (
        <ThemeProvider theme={props.context.theme}>
            <Autocomplete
                freeSolo={!zones}
                autoHighlight
                clearOnBlur
                fullWidth
                size="small"
                // A stored name the browser does not list stays one.
                options={zones && shown && !zones.includes(shown) ? [shown, ...zones] : (zones ?? [])}
                filterOptions={filterOptions}
                value={shown || null}
                onChange={(event, zone) => {
                    // An emptied text is the start of another name; it counts when the field is left.
                    if (event.type !== 'change') {
                        store(zone ?? '');
                    }
                }}
                renderInput={params => (
                    <TextField
                        {...params}
                        variant="standard"
                        // Below the field, where the long names of zones have room.
                        helperText={shown ? undefined : holds}
                        onBlur={event => store(event.target.value.trim())}
                    />
                )}
            />
        </ThemeProvider>
    );
}
