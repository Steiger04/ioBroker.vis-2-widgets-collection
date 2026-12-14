/**
 * Uhr und Tagesblick — the time of day and what belongs to the day (ADR-0127).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimeDayViewCollection from './DateTimeDayViewCollection';
import { dayViewFieldGroups } from './dayViewFields';
import { DAY_VIEW_START } from './dayViewPlan';
import { DAY_VIEW_LOCATION } from './dayViewSunFields';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime). Its panel groups: `dayViewFields`.
 */
class DateTimeDayViewCollectionWidget extends Generic<WidgetRegistry['tplDateTimeDayViewCollectionWidget']> {
    /** The Start-Anordnung ({@link DAY_VIEW_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = DAY_VIEW_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeDayViewCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeDayViewCollectionWidget',
            visWidgetLabel: 'datetime_day_view_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_day_view_collection_widget_help',
            visOrder: 1,
            visAttrs: dayViewFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(DAY_VIEW_START),
                position: 'relative',
            },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-day-view.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={this.props.context.systemConfig?.common}
                edited={this.state.editMode ? props.id : undefined}
                location={DAY_VIEW_LOCATION}
                appointments
            >
                <DateTimeDayViewCollection systemDate={this.props.context.dateFormat} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeDayViewCollectionWidget;
