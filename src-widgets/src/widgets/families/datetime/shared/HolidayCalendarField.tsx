/**
 * The field of the Feiertagskalender in the attribute panel (ADR-0139 no. 8): a text with the calendar names of the
 * widget's list as suggestions.
 *
 * @module widgets/families/datetime/shared/HolidayCalendarField
 * @remarks
 * The panel works nothing out: the widget on the canvas — the Kalender or the Tagesblick — tells the `_calName` values
 * of its list (`kalendernamen`, `widgets/families/datetime/shared/panelReport`). With several widgets selected it tells nothing, so there are no
 * suggestions; a name the list does not hold is no fault (with seven days of ical it would mostly be a false alarm),
 * so the field never says „not found“.
 */
import { Autocomplete, TextField, ThemeProvider } from '@mui/material';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';
import { useToldBy } from './panelReport';

import type { ExtendedField } from '@/types/field-definitions/extended-field';

/** The stored key. */
const NAME = 'feiertagskalender';

/** Props of {@link HolidayCalendarField}. */
interface HolidayCalendarFieldProps {
    readonly data: WidgetData;
    /** Writes a patch into every selected widget (`null` deletes a key). */
    readonly onDataChange: (patch: WidgetData) => void;
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** No suggestions. */
const NONE: readonly string[] = [];

/**
 * Renders the field.
 *
 * @param fieldProps - See {@link HolidayCalendarFieldProps}.
 * @param fieldProps.data - The data vis-2 hands the field.
 * @param fieldProps.onDataChange - Writes a patch into every selected widget.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The field under the theme of the editor.
 */
function HolidayCalendarField({ data, onDataChange, props }: HolidayCalendarFieldProps): ReactElement {
    const names = useToldBy(props, 'kalendernamen') ?? NONE;
    const stored = readSelectedWidgetDatas(data, props).map(one => String(one[NAME] ?? ''));
    const differ = stored.some(name => name !== stored[0]);
    const shown = differ ? '' : stored[0];

    /** Stores a name, or nothing for an empty text. */
    const store = (text: string): void => {
        const name = text.trim();
        if (name !== shown) {
            onDataChange({ [NAME]: name || null });
        }
    };

    return (
        <ThemeProvider theme={props.context.theme}>
            <Autocomplete
                freeSolo
                fullWidth
                size="small"
                options={[...names]}
                value={shown}
                onChange={(_event, name) => store(name ?? '')}
                renderInput={params => (
                    <TextField
                        {...params}
                        variant="standard"
                        placeholder={differ ? translate('frame_field_mixed') : undefined}
                        onBlur={event => store(event.target.value)}
                    />
                )}
            />
        </ThemeProvider>
    );
}

/**
 * The field `feiertagskalender`: a text, empty (none) by default; once a list is chosen.
 *
 * @returns The custom field.
 */
export const holidayCalendarField = (): RxWidgetInfoAttributesField | ExtendedField => ({
    name: NAME,
    type: 'custom',
    label: 'datetime_feiertagskalender',
    tooltip: 'datetime_feiertagskalender_tooltip',
    storedValue: 'string',
    // Empty is none, as an unset one: the assistant's catalog needs a shaped default of a custom field.
    default: '',
    hidden: (data: WidgetData) => !data.termine,
    component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
        <HolidayCalendarField
            data={data}
            onDataChange={onDataChange}
            props={props}
        />
    )),
});
