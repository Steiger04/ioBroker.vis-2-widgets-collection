/**
 * Uhr und Tagesblick — the time of day and what belongs to the day (ADR-0127).
 *
 * @module DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget
 */

import type { WidgetRegistry } from '../types';
import Generic from '../Generic';
import { appointmentFields } from '../lib/datetime/appointmentFields';
import { clockFields } from '../lib/datetime/clockFields';
import { DATETIME_SET } from '../lib/datetime/datetimeSet';
import { holidayFields } from '../lib/datetime/holidayFields';
import { noteField } from '../lib/datetime/PanelNote';
import { ReportingWidgetContext } from '../lib/datetime/panelReport';
import { sunFields } from '../lib/datetime/sunFields';
import WidgetAppointments from '../lib/datetime/WidgetAppointments';
import WidgetLocation from '../lib/datetime/WidgetLocation';
import WidgetTime from '../lib/datetime/WidgetTime';
import { createAiGuideField } from '../lib/fieldFactories';
import { familyCommonFields } from '../lib/widgetFamily/familyCommonFields';
import { contentInsetField, viewField } from '../lib/widgetFamily/stageFields';
import { startStyleOf } from '../lib/widgetFamily/startArrangement';

import DateTimeDayViewCollection from './DateTimeDayViewCollection';
import { DAY_VIEW_START } from './dayViewPlan';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * The panel's groups carry a field with a default each: the host folds a group without one and drops its
 * fields. Their names are stored with every placed widget (`g_<name>`).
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
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('datetime_day_view_collection_widget_ai_guide'),
                        ...familyCommonFields(),
                    ],
                },
                {
                    name: 'clock',
                    label: 'datetime_group_clock',
                    fields: [...clockFields(), noteField('platzUhr', 'info')],
                },
                {
                    name: 'sun',
                    label: 'datetime_group_sun',
                    fields: [...sunFields(), noteField('platzSonne', 'info')],
                },
                {
                    name: 'events',
                    label: 'datetime_group_events',
                    fields: [...appointmentFields(), ...holidayFields(), noteField('platzTermine', 'info')],
                },
                {
                    name: 'display',
                    label: 'datetime_group_display',
                    fields: [viewField(), contentInsetField()],
                },
            ],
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
            <ReportingWidgetContext.Provider value={this.state.editMode ? props.id : undefined}>
                <WidgetTime stored={props.widget.data}>
                    <WidgetLocation
                        stored={props.widget.data}
                        system={this.props.context.systemConfig?.common}
                    >
                        <WidgetAppointments stored={props.widget.data}>
                            <DateTimeDayViewCollection systemDate={this.props.context.dateFormat} />
                        </WidgetAppointments>
                    </WidgetLocation>
                </WidgetTime>
            </ReportingWidgetContext.Provider>,
            props,
        );
    }
}

export default DateTimeDayViewCollectionWidget;
