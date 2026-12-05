/**
 * A note of the widget in its attribute panel: the widget on the canvas writes it, the panel shows it.
 *
 * @module lib/datetime/PanelNote
 * @remarks
 * The host decides whether a field is shown only when it draws the panel, the widget speaks at any time. So
 * the field is always there, and its row takes no room while the widget has nothing to say.
 */
import { GlobalStyles, ThemeProvider } from '@mui/material';
import type { RxWidgetInfoAttributesField, RxWidgetInfoCustomComponentProperties } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox } from '../../components/controls';
import { guardWidgetData } from '../fieldFactories';
import { useToldBy, type NoteTopic } from './panelReport';

/** The row of the host that holds nothing but a silent note. */
const SILENT_ROW = { 'tr:has([data-datetime-silent])': { display: 'none' } };

/** Props of {@link PanelText}. */
interface PanelTextProps {
    readonly text: string;
    readonly tone?: 'info' | 'warning';
    /** What vis-2 hands a custom field. */
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/**
 * A text in the attribute panel, under the theme of the editor.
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
            <InfoBox
                text={text}
                tone={tone}
            />
        </ThemeProvider>
    );
}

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
        <>
            <GlobalStyles styles={SILENT_ROW} />
            <span data-datetime-silent="" />
        </>
    );
}

/**
 * The panel field of a note. It stores nothing: no data key carries a colon.
 *
 * @param about - What the note is about.
 * @param tone - `warning` where something is wrong.
 * @returns The field; it stands below the one it is about.
 */
export const noteField = (about: NoteTopic, tone: PanelNoteProps['tone'] = 'warning'): RxWidgetInfoAttributesField => ({
    name: `hinweis:${about}`,
    type: 'custom',
    label: '',
    noBinding: true,
    component: guardWidgetData((_field: unknown, _data, _onDataChange, props) => (
        <PanelNote
            about={about}
            tone={tone}
            props={props}
        />
    )),
});
