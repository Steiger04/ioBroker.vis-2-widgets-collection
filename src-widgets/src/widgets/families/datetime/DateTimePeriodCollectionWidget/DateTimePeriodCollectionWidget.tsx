/**
 * Zeitraum — Von and Bis as Kalendertage, Tageszeiten or Zeitpunkte, its Lage, and Aktiv (ADR-0127, ADR-0137,
 * ADR-0138).
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/DateTimePeriodCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { periodFieldGroups, periodPickFieldsOf } from './periodFields';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import type { MissingTimeSays } from '@/widgets/families/datetime/shared/WidgetTime';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimePeriodCollection from './DateTimePeriodCollection';
import { PERIOD_START } from './periodPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * What follows here from a missing time: no Lage that needs the clock; without the zone, days of the form `tag` and
 * Zeitpunkte can be neither shown nor set (ADR-0143 no. 6).
 */
const MISSING_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone_zeitraum',
    server: 'datetime_ausfall_server_ohne_zeit_zeitraum',
};

/**
 * Widget entry (vis-2 runtime). Its panel groups: `periodFields`.
 */
class DateTimePeriodCollectionWidget extends Generic<WidgetRegistry['tplDateTimePeriodCollectionWidget']> {
    /** The Start-Anordnung ({@link PERIOD_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = PERIOD_START;

    /**
     * The Lese-Naht of Von and Bis: an end that misses its object or form (inserted by the assistant) reads them as
     * its pick would have stored them, by the Art; nothing is written.
     */
    static dataPickFieldsOf = periodPickFieldsOf;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimePeriodCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimePeriodCollectionWidget',
            visWidgetLabel: 'datetime_period_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_period_collection_widget_help',
            visOrder: 6,
            visAttrs: periodFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(PERIOD_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-period.png',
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
            >
                <DateTimePeriodCollection
                    weekStart={weekStartOf(system, this.props.context.lang)}
                    storedArt={props.widget.data.art}
                />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimePeriodCollectionWidget;
