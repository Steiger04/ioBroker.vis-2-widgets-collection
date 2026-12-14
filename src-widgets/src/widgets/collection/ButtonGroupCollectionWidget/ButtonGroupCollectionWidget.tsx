/**
 * Button-group collection widget.
 *
 * @module widgets/ButtonGroupCollectionWidget
 */

import React from 'react';
import Generic from '@/core/widget/Generic';
import buttonGroupFields from './buttonGroupFields';
import commonFields from '@/core/fields/commonFields';
import { stateEditorGroup } from '@/core/fields/stateEditorFields';
import commonObjectFields from '@/core/fields/commonObjectFields';
import delayFields from '@/core/fields/delayFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { ANY_VALUE_TYPES } from '@/core/state/allowedOidTypes';
import ButtonGroupCollection from './ButtonGroupCollection';

import type { RxRenderWidgetProps, RxWidgetInfo, RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';
import type { WidgetRegistry } from '@/types';

class ButtonGroupCollectionWidget extends Generic<WidgetRegistry['tplButtonGroupCollectionWidget']> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplButtonGroupCollectionWidget',
            visSet: 'vis-2-widgets-collection', // Widget set name in which this widget is located
            visSetLabel: 'widgets_collection', // Widget set translated label (should be defined only in one widget of a set)
            visName: 'ButtonGroupCollectionWidget', // Name of widget
            visWidgetLabel: 'button_group_collection_widget', // Label for widget
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'button_group_collection_widget_help',
            visOrder: 7,
            visAttrs: [
                {
                    name: 'common', // group name
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('button_group_collection_widget_ai_guide'), ...commonFields()],
                },
                {
                    name: 'buttonGroup',
                    label: 'button_group',
                    fields: [
                        ...commonObjectFields(ANY_VALUE_TYPES),
                        ...delayFields(),
                        ...buttonGroupFields(),
                    ] as RxWidgetInfoAttributesField[],
                },
                {
                    name: 'active',
                    label: 'group_active',
                    // No aliasActive: the alias resolver has no Active stage, a stored value stays without effect.
                    fields: commonFields({ groupName: 'Active', allFields: false }).filter(
                        field => field.name !== 'aliasActive',
                    ),
                },
                stateEditorGroup(),
                // check here all possible types https://github.com/ioBroker/ioBroker.vis/blob/react/src/src/Attributes/Widget/SCHEMA.md
            ],
            visDefaultStyle: {
                width: '100%',
                height: '100px',
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-button-group.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<ButtonGroupCollection />, props);
    }
}

export default ButtonGroupCollectionWidget;
