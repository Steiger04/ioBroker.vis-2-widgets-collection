/**
 * Wecker — sets one Tageszeit, with Wochentage and Aktiv, by steps on the widget; something else triggers it
 * (ADR-0127, ADR-0136).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/DateTimeAlarmCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { alarmFieldGroups } from './alarmFields';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import type { LocationNaming } from '@/widgets/families/datetime/shared/WidgetLocation';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import type { MissingTimeSays } from '@/widgets/families/datetime/shared/WidgetTime';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimeAlarmCollection from './DateTimeAlarmCollection';
import { ALARM_START } from './alarmPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/** What follows here from a missing time: the Tageszeit stays and can be set, only its next occurrence goes. */
const MISSING_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone_wecker',
    server: 'datetime_ausfall_server_ohne_zeit_wecker',
};

/** The sun of ioBroker's place lights its sky; without one it shines by the clock, so none is missed. */
const LOCATION: LocationNaming = { showsSun: () => false };

/**
 * Widget entry (vis-2 runtime). Its panel groups: `alarmFields`. It names only the time to the family's sources:
 * its Stellwerte are id fields of their own.
 */
class DateTimeAlarmCollectionWidget extends Generic<WidgetRegistry['tplDateTimeAlarmCollectionWidget']> {
    /** The Start-Anordnung ({@link ALARM_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = ALARM_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeAlarmCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeAlarmCollectionWidget',
            visWidgetLabel: 'datetime_alarm_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_alarm_collection_widget_help',
            visOrder: 5,
            visAttrs: alarmFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(ALARM_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-alarm.png',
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
                says={MISSING_TIME}
                location={LOCATION}
            >
                <DateTimeAlarmCollection weekStart={weekStartOf(system, this.props.context.lang)} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeAlarmCollectionWidget;
