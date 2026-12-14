/**
 * Tagesring — the day as a 24-hour ring, as an analogue clock face (ADR-0127) or as the ring of the Lichtphasen
 * (ADR-0145).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { DAY_RING_LOCATION, dayRingFieldGroups, readDayRingData } from './dayRingFields';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimeDayRingCollection from './DateTimeDayRingCollection';
import { DAY_RING_START } from './dayRingPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime). Its panel groups: `dayRingFields`.
 */
class DateTimeDayRingCollectionWidget extends Generic<WidgetRegistry['tplDateTimeDayRingCollectionWidget']> {
    /** The Start-Anordnung ({@link DAY_RING_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = DAY_RING_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeDayRingCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeDayRingCollectionWidget',
            visWidgetLabel: 'datetime_day_ring_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_day_ring_collection_widget_help',
            visOrder: 2,
            visAttrs: dayRingFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(DAY_RING_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-day-ring.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={this.props.context.systemConfig?.common}
                edited={this.state.editMode ? props.id : undefined}
                location={DAY_RING_LOCATION}
                // The clock face and the Lichtphasen read no Terminquelle and tell the panel nothing of it.
                appointments={!['zifferblatt', 'lichtphasen'].includes(readDayRingData(this.state.rxData).darstellung)}
            >
                <DateTimeDayRingCollection systemDate={this.props.context.dateFormat} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeDayRingCollectionWidget;
