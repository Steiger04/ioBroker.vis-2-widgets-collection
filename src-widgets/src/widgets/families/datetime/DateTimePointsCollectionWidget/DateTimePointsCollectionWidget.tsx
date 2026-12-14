/**
 * Zeitpunkte — a list of entries, each showing how long a point in time is still ahead or how long ago it was
 * (ADR-0127, ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { pointsFieldGroups, pointsPickFieldsOf } from './pointsFields';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import type { MissingTimeSays } from '@/widgets/families/datetime/shared/WidgetTime';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimePointsCollection from './DateTimePointsCollection';
import { POINTS_START } from './pointsPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/** What follows here from a missing time: the zone reads only the days, „now“ every distance (ADR-0129). */
const MISSING_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone_zeitpunkte',
    server: 'datetime_ausfall_server_ohne_zeit_zeitpunkte',
};

/**
 * Widget entry (vis-2 runtime). Its panel groups: `pointsFields`. It names only the time to the family's sources:
 * the data points of its entries are its own numbered id fields.
 */
class DateTimePointsCollectionWidget extends Generic<WidgetRegistry['tplDateTimePointsCollectionWidget']> {
    /** The Start-Anordnung ({@link POINTS_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = POINTS_START;

    /**
     * The Lese-Naht of the entries: an entry that misses Deutung, form or unit (inserted by the assistant) reads
     * them from the object of its data point as its pick would have stored them; nothing is written.
     */
    static dataPickFieldsOf = pointsPickFieldsOf;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimePointsCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimePointsCollectionWidget',
            visWidgetLabel: 'datetime_points_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_points_collection_widget_help',
            visOrder: 3,
            visAttrs: pointsFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(POINTS_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-points.png',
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
                <DateTimePointsCollection />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimePointsCollectionWidget;
