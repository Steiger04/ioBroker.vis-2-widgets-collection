/**
 * State Collection widget.
 *
 * @module widgets/StateCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';

import commonFields from '@/core/fields/commonFields';
import { stateEditorGroup } from '@/core/fields/stateEditorFields';
import commonObjectFields from '@/core/fields/commonObjectFields';
import delayFields from '@/core/fields/delayFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { pushButtonModeActive } from '@/core/state/filledStateRows';
import stateFields from '@/core/fields/stateFields';
import { ANY_VALUE_TYPES } from '@/core/state/allowedOidTypes';
import StateCollection from './StateCollection';

import type { RxWidgetInfo, RxRenderWidgetProps, RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

class StateCollectionWidget extends Generic<WidgetRegistry['tplStateCollectionWidget']> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplStateCollectionWidget',
            visSet: 'vis-2-widgets-collection',
            visSetLabel: 'widgets_collection',
            visSetColor: '#0C0A43',
            visName: 'StateCollectionWidget',
            visWidgetLabel: 'state_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'state_collection_widget_help',
            visOrder: 4,
            visAttrs: [
                {
                    name: 'common', // group name
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('state_collection_widget_ai_guide'), ...commonFields()],
                },
                {
                    name: 'button', // group name
                    label: 'group_button',
                    fields: [
                        ...commonObjectFields(ANY_VALUE_TYPES),
                        // A push button writes at once: delay and sampling do not apply there.
                        ...delayFields({ hiddenWhen: pushButtonModeActive }),
                        ...stateFields(),
                    ] as RxWidgetInfoAttributesField[],
                },
                stateEditorGroup(),
            ],
            visDefaultStyle: {
                width: '100%',
                height: '100px',
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-state.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<StateCollection />, props);
    }
}

export default StateCollectionWidget;
