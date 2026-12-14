/**
 * Kalender — a Monatsblatt with the Termine of its days and below it the Tagesdetails of a Blicktag (ADR-0127,
 * ADR-0139).
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/DateTimeCalendarCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { calendarFieldGroups } from './calendarFields';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import type { LocationNaming } from '@/widgets/families/datetime/shared/WidgetLocation';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import type { MissingTimeSays } from '@/widgets/families/datetime/shared/WidgetTime';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import { CALENDAR_START } from './calendarPlan';
import DateTimeCalendarCollection from './DateTimeCalendarCollection';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * What follows here from a missing time: no today; without the zone, days of the form `tag` can be neither shown nor
 * chosen (ADR-0143 no. 6, ADR-0135 Nachtrag „without a known today“).
 */
const MISSING_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone_kalender',
    server: 'datetime_ausfall_server_ohne_zeit_kalender',
};

/**
 * The Standort of the Mondtage: ioBroker's, only to turn the moons round south of the equator (ADR-0145 no. 5). The
 * Kalender has no fields for one, and a missing one is never told: its moons then stand as in the north.
 */
const MOON_PLACE: LocationNaming = { showsSun: () => false };

/**
 * Widget entry (vis-2 runtime). Its panel groups: `calendarFields`.
 */
class DateTimeCalendarCollectionWidget extends Generic<WidgetRegistry['tplDateTimeCalendarCollectionWidget']> {
    /** The Start-Anordnung ({@link CALENDAR_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = CALENDAR_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeCalendarCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeCalendarCollectionWidget',
            visWidgetLabel: 'datetime_calendar_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_calendar_collection_widget_help',
            visOrder: 7,
            visAttrs: calendarFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(CALENDAR_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-calendar.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);
        const system = this.props.context.systemConfig?.common;

        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={system}
                edited={this.state.editMode ? props.id : undefined}
                appointments
                location={props.widget.data.mondtageZeigen === true ? MOON_PLACE : undefined}
                says={MISSING_TIME}
            >
                <DateTimeCalendarCollection weekStart={weekStartOf(system, this.props.context.lang)} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeCalendarCollectionWidget;
