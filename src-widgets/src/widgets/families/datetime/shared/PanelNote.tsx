/**
 * The fields of the attribute panel that only show something: a text, or a note the widget on the canvas writes.
 *
 * @module widgets/families/datetime/shared/PanelNote
 * @remarks
 * The host decides whether a field is shown only when it draws the panel, the widget speaks at any time. So
 * the field of a note is always there, and its row takes no room while the widget has nothing to say.
 */
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { displayField, PanelText, SilentRow, type DisplayFieldOptions } from '@/widgets/families/shared/panelDisplay';
import { useToldBy, type NoteTopic } from './panelReport';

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
