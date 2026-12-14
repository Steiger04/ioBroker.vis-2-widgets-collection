/**
 * Input Collection widget.
 *
 * @module widgets/InputCollectionWidget
 */

import React from 'react';
import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';

import commonFields from '@/core/fields/commonFields';
import { stateEditorGroup } from '@/core/fields/stateEditorFields';
import commonObjectFields from '@/core/fields/commonObjectFields';
import delayFields from '@/core/fields/delayFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import inputFields from './inputFields';
import stateFields from '@/core/fields/stateFields';
import { INPUT_ENTRY_TYPES } from '@/core/state/allowedOidTypes';
import InputCollection from './InputCollection';

import type { RxWidgetInfo, RxRenderWidgetProps, RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

class InputCollectionWidget extends Generic<WidgetRegistry['tplInputCollectionWidget']> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplInputCollectionWidget',
            visSet: 'vis-2-widgets-collection',
            visSetLabel: 'widgets_collection',
            visSetColor: '#0C0A43',
            visName: 'InputCollectionWidget',
            visWidgetLabel: 'input_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'input_collection_widget_help',
            visOrder: 1,
            visAttrs: [
                {
                    name: 'common', // group name
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('input_collection_widget_ai_guide'), ...commonFields()],
                },
                {
                    name: 'input', // group name
                    label: 'group_input',
                    fields: [
                        // The range guides the spinner only: without a real one there is no limit.
                        ...commonObjectFields(INPUT_ENTRY_TYPES, { inventRange: false }),
                        ...delayFields(),
                        ...inputFields(),
                        ...stateFields({ onlyStates: false }),
                    ] as RxWidgetInfoAttributesField[],
                },
                stateEditorGroup(),
            ],
            visDefaultStyle: {
                width: '100%',
                height: '100px',
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-input.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<InputCollection />, props);
    }
}

export default InputCollectionWidget;
