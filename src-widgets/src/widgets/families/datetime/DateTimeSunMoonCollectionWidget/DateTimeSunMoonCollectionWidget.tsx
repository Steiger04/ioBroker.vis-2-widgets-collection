/**
 * Sonne & Mond — the moon as a picture, its cycle, or where the sun stands over the house (ADR-0145, ADR-0127
 * Nachtrag 2026-12-11).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { SUN_MOON_LOCATION, sunMoonFieldGroups } from './sunMoonFields';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import DateTimeSunMoonCollection from './DateTimeSunMoonCollection';
import { MOON_START } from './moonPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime). Its panel groups: `sunMoonFields`.
 */
class DateTimeSunMoonCollectionWidget extends Generic<WidgetRegistry['tplDateTimeSunMoonCollectionWidget']> {
    /** The Start-Anordnung ({@link MOON_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = MOON_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplDateTimeSunMoonCollectionWidget',
            ...DATETIME_SET,
            visName: 'DateTimeSunMoonCollectionWidget',
            visWidgetLabel: 'datetime_sun_moon_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'datetime_sun_moon_collection_widget_help',
            visOrder: 8,
            visAttrs: sunMoonFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(MOON_START),
                position: 'relative',
            },
            // Made from its preview scene (`src/preview/scenes`).
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-datetime-sun-moon.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={this.props.context.systemConfig?.common}
                edited={this.state.editMode ? props.id : undefined}
                location={SUN_MOON_LOCATION}
            >
                <DateTimeSunMoonCollection systemDate={this.props.context.dateFormat} />
            </WidgetSources>,
            props,
        );
    }
}

export default DateTimeSunMoonCollectionWidget;
