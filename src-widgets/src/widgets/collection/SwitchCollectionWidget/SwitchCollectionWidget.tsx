/**
 * Switch Collection widget.
 *
 * @module widgets/SwitchCollectionWidget
 */

import React from 'react';
import Generic from '@/core/widget/Generic';
import commonFields from '@/core/fields/commonFields';
import { stateEditorGroup } from '@/core/fields/stateEditorFields';
import commonObjectFields from '@/core/fields/commonObjectFields';
import delayFields from '@/core/fields/delayFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import switchFields from './switchFields';
import SwitchCollection from './SwitchCollection';

import type { RxWidgetInfo, RxRenderWidgetProps, RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';
import type { WidgetRegistry } from '@/types';

class SwitchCollectionWidget extends Generic<WidgetRegistry['tplSwitchCollectionWidget']> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplSwitchCollectionWidget',
            visSet: 'vis-2-widgets-collection',
            visSetLabel: 'widgets_collection',
            visName: 'SwitchCollectionWidget',
            visWidgetLabel: 'switch_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'switch_collection_widget_help',
            visOrder: 3,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('switch_collection_widget_ai_guide'), ...commonFields()],
                },
                {
                    name: 'switch',
                    label: 'group_switch',
                    fields: [
                        ...commonObjectFields(['boolean']),
                        ...delayFields(),
                        ...switchFields(),
                    ] as RxWidgetInfoAttributesField[],
                },
                stateEditorGroup({ fixedRows: true }),
            ],
            visDefaultStyle: {
                width: '100%',
                height: '100px',
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-switch.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<SwitchCollection />, props);
    }
}

export default SwitchCollectionWidget;
