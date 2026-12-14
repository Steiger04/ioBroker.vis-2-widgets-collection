/**
 * The fields of the attribute panel that only show something: a text, or a note the widget on the canvas writes.
 *
 * @module widgets/families/datetime/shared/PanelNote
 * @remarks
 * The host decides whether a field is shown only when it draws the panel, the widget speaks at any time. So
 * the field of a note is always there, and its row takes no room while the widget has nothing to say.
 */
import { Box, GlobalStyles, ThemeProvider } from '@mui/material';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { useToldBy, type NoteTopic } from './panelReport';

/** What a field that only shows something may differ in. */
interface DisplayFieldOptions {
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
interface PanelTextProps {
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
function PanelText({ text, tone, props }: PanelTextProps): ReactElement {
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

/**
 * A panel field that only says something.
 *
 * @param name - Its name, with a colon.
 * @param text - What it says; asked for when it is drawn, as there are no translations before.
 * @param hidden - When it does not.
 * @returns The field.
 */
export const textField = (
    name: `${string}:${string}`,
    text: (data: WidgetData) => string,
    hidden: DisplayFieldOptions['hidden'],
): RxWidgetInfoAttributesField =>
    displayField(
        name,
        (data, props) => (
            <PanelText
                text={text(data)}
                props={props}
            />
        ),
        { hidden },
    );

/** Props of {@link PanelNote}. */
interface PanelNoteProps {
    /** What the note is about. */
    readonly about: NoteTopic;
    readonly tone: 'info' | 'warning';
    /** What vis-2 hands a custom field. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** The note, under the theme of the editor. */
function PanelNote({ about, tone, props }: PanelNoteProps): ReactElement {
    const text = useToldBy(props, about);

    return text ? (
        <PanelText
            text={text}
            tone={tone}
            props={props}
        />
    ) : (
        <SilentRow />
    );
}

/**
 * The panel field of a note.
 *
 * @param about - What the note is about.
 * @param tone - `warning` where something is wrong.
 * @returns The field; it stands below the one it is about.
 */
export const noteField = (about: NoteTopic, tone: PanelNoteProps['tone'] = 'warning'): RxWidgetInfoAttributesField =>
    displayField(`hinweis:${about}`, (_data, props) => (
        <PanelNote
            about={about}
            tone={tone}
            props={props}
        />
    ));
