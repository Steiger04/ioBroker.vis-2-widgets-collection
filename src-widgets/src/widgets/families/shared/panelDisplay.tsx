/**
 * What a field of the attribute panel that only shows something is made of: the field, its text and the row that
 * takes no room.
 *
 * @module widgets/families/shared/panelDisplay
 * @remarks
 * The host decides whether a field is shown only when it draws the panel. A field whose text depends on something
 * read later is always there, and its row takes no room while there is nothing to say ({@link SilentRow}).
 */
import { Box, GlobalStyles, ThemeProvider } from '@mui/material';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { guardWidgetData } from '@/core/fields/fieldFactories';
import { InfoBox } from '@/core/ui/controls';

/** What a field that only shows something may differ in. */
export interface DisplayFieldOptions {
    readonly label?: string;
    readonly hidden?: (data: WidgetData) => boolean;
}

/**
 * A panel field that only shows something. It stores nothing: no data key carries a colon.
 *
 * @param name - Its name, with a colon.
 * @param show - Draws it from the data of the widget and what vis-2 hands a custom field; the theme of the editor is
 *   its own to provide.
 * @param options - Its label and when it is hidden.
 * @returns The field.
 */
export const displayField = (
    name: `${string}:${string}`,
    show: (data: WidgetData, props: RxWidgetInfoCustomComponentProperties) => ReactElement,
    options: DisplayFieldOptions = {},
): RxWidgetInfoAttributesField => ({
    name,
    type: 'custom',
    label: '',
    noBinding: true,
    ...options,
    component: guardWidgetData((_field: unknown, data, _onDataChange, props) => show(data, props)),
});

/** The row of the host that holds nothing but a silent note. */
const SILENT_ROW = { 'tr:has([data-datetime-silent])': { display: 'none' } };

/**
 * Takes the host's row it stands in out of the panel: for a field that has nothing to show, which the host cannot
 * hide (it decides only when it draws the panel).
 *
 * @returns The marker of the row.
 */
export function SilentRow(): ReactElement {
    return (
        <>
            <GlobalStyles styles={SILENT_ROW} />
            <span data-datetime-silent="" />
        </>
    );
}

/** Props of {@link PanelText}. */
export interface PanelTextProps {
    readonly text: string;
    readonly tone?: 'info' | 'warning';
    /** What vis-2 hands a custom field. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/**
 * A text in the attribute panel, under the theme of the editor: one line per line of the text (a note on a list
 * names each entry on a line of its own).
 *
 * @param textProps - See {@link PanelTextProps}.
 * @param textProps.text - The text.
 * @param textProps.tone - `warning` where something is wrong.
 * @param textProps.props - The vis-2 editor context.
 * @returns The text in a box.
 */
export function PanelText({ text, tone, props }: PanelTextProps): ReactElement {
    return (
        <ThemeProvider theme={props.context.theme}>
            <InfoBox tone={tone}>
                <Box
                    component="span"
                    sx={{ whiteSpace: 'pre-line' }}
                >
                    {text}
                </Box>
            </InfoBox>
        </ThemeProvider>
    );
}
