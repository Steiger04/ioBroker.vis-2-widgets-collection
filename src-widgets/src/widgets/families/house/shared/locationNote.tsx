/**
 * The note in the attribute panel that the drawn house knows no location.
 *
 * @module widgets/families/house/shared/locationNote
 * @remarks
 * For every type with a drawing: without a location the picture shows a neutral day, and the panel says why. The
 * field asks for the location itself (`houseLocation`), as the panel's context holds no system settings.
 */
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { displayField, PanelText, SilentRow } from '@/widgets/families/shared/panelDisplay';
import { useHouseLocation } from './houseLocation';

import type { RxWidgetInfoAttributesField, RxWidgetInfoCustomComponentProperties } from '@iobroker/types-vis-2';

/** The note; its row takes no room while the location is read and once there is one. */
function LocationNote({ props }: { props: RxWidgetInfoCustomComponentProperties }): ReactElement {
    return useHouseLocation(props.context.socket) === null ? (
        <PanelText
            text={translate('house_ohne_standort')}
            props={props}
        />
    ) : (
        <SilentRow />
    );
}

/**
 * The panel field of the note.
 *
 * @returns The field.
 */
export const locationNoteField = (): RxWidgetInfoAttributesField =>
    displayField('hinweis:standort', (_data, props) => <LocationNote props={props} />);
