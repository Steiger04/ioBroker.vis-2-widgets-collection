/**
 * Slider Collection widget.
 *
 * @module widgets/SliderCollectionWidget
 */

import React from 'react';
import Generic from '@/core/widget/Generic';

import commonFields from '@/core/fields/commonFields';
import { stateEditorGroup } from '@/core/fields/stateEditorFields';
import commonObjectFields from '@/core/fields/commonObjectFields';
import delayFields from '@/core/fields/delayFields';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import sliderFields from './sliderFields';
import SliderCollection from './SliderCollection';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';
import type { WidgetRegistry } from '@/types';

class SliderCollectionWidget extends Generic<WidgetRegistry['tplSliderCollectionWidget']> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplSliderCollectionWidget',
            visSet: 'vis-2-widgets-collection',
            visSetLabel: 'widgets_collection',
            visName: 'SliderCollectionWidget',
            visWidgetLabel: 'slider_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'slider_collection_widget_help',
            visOrder: 5,
            visAttrs: [
                {
                    name: 'common', // group name
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('slider_collection_widget_ai_guide'), ...commonFields()],
                },
                {
                    name: 'slider',
                    label: 'group_slider',
                    fields: [...commonObjectFields(['number']), ...delayFields(), ...sliderFields()],
                },
                {
                    name: 'active',
                    label: 'group_active',
                    fields: [...commonFields({ groupName: 'Active', allFields: false })],
                },
                stateEditorGroup({ markerLayer: true }),
            ],
            visDefaultStyle: {
                width: '100%',
                height: '100px',
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-slider.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<SliderCollection />, props);
    }
}

export default SliderCollectionWidget;
