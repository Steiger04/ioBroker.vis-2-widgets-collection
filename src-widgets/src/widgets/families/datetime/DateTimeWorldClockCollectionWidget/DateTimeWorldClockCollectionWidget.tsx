/**
 * Weltzeit — the time of day at several Orte of the world, each in its own zone (ADR-0127).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { SHOWS_NO_TIME, type MissingTimeSays } from '@/widgets/families/datetime/shared/WidgetTime';
import { worldClockFieldGroups } from './worldClockFields';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimeWorldClockCollection from './DateTimeWorldClockCollection';
import { WORLD_CLOCK_START } from './worldClockPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * What follows here from a missing time: an Ort with a zone of its own keeps its time while the widget's zone is
 * unknown (ADR-0129 Nachtrag „a zone per Ort“); without „now“ no line has one.
 */
const MISSING_TIME: MissingTimeSays = { ...SHOWS_NO_TIME, zone: 'datetime_ausfall_zone_weltzeit' };

/**
 * Widget entry (vis-2 runtime). Its panel groups: `worldClockFields`.
 */
class DateTimeWorldClockCollectionWidget extends Generic<WidgetRegistry['tplDateTimeWorldClockCollectionWidget']> {
    /** The Start-Anordnung ({@link WORLD_CLOCK_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = WORLD_CLOCK_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeWorldClockCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeWorldClockCollectionWidget',
            visWidgetLabel: 'datetime_world_clock_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_world_clock_collection_widget_help',
            visOrder: 4,
            visAttrs: worldClockFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(WORLD_CLOCK_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-world-clock.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={this.props.context.systemConfig?.common}
                edited={this.state.editMode ? props.id : undefined}
                says={MISSING_TIME}
            >
                <DateTimeWorldClockCollection stored={props.widget.data} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeWorldClockCollectionWidget;
