/**
 * Servicemeldungen — the active Meldungen of a list of devices (ADR-0118 Nachtrag 2026-11-29, ADR-0121).
 *
 * @module HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget
 */

import type { WidgetRegistry } from '../types';
import Generic from '../Generic';
import { createAiGuideField } from '../lib/fieldFactories';
import { centralServiceMessagesFields } from '../lib/heating/centralServiceMessagesFields';
import {
    SERVICE_MESSAGES_ENTRIES,
    serviceMessagesBindingFields,
    serviceMessagesValueFields,
} from '../lib/heating/serviceMessagesFields';
import { heatingCommonFields } from '../lib/heating/heatingCommonFields';
import { HEATING_SET } from '../lib/heating/heatingSet';
import { numberedMeaningPickFields } from '../lib/heating/meaningPick';
import { withValveStatePickFields } from '../lib/heating/valveListShape';

import HeatingServiceMessagesCollection from './HeatingServiceMessagesCollection';
import { SERVICE_MESSAGES_START_SIZE } from './serviceMessagesStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), a Haus-Typ whose
 * entries are devices counted by `eintragAnzahl`, each with `erreichbarkeit{n}` as its main Bedeutung
 * (ADR-0118 Nachtrag 2026-11-29, ADR-0121): the class reads them up to the counter through the
 * Lese-Naht ({@link HeatingServiceMessagesCollectionWidget.dataPickFieldsOf}), so data without
 * objects and mappings — as the assistant writes it — reads like picked data. It starts at its Voll design size plus the standard
 * Inhaltsabstand in px; in a grid section it takes one section column, as the Raumthermostat.
 */
class HeatingServiceMessagesCollectionWidget extends Generic<
    WidgetRegistry['tplHeatingServiceMessagesCollectionWidget']
> {
    /**
     * The Lese-Naht of the devices: every Bedeutung of the device subset for n = 1 … `eintragAnzahl`,
     * from the list declaration the fields are built from; and the valves' Ventilzustand.
     */
    static dataPickFieldsOf = withValveStatePickFields(numberedMeaningPickFields(SERVICE_MESSAGES_ENTRIES));

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingServiceMessagesCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingServiceMessagesCollectionWidget',
            visWidgetLabel: 'heating_service_messages_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_service_messages_collection_widget_help',
            visOrder: 7,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('heating_service_messages_collection_widget_ai_guide'),
                        ...heatingCommonFields(),
                    ],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: serviceMessagesBindingFields(),
                },
                {
                    name: 'central_service_messages',
                    label: 'heating_group_zusatz',
                    fields: centralServiceMessagesFields({
                        searchRange: true,
                        notice: 'heating_zusatz_servicemeldungen_hinweis',
                    }),
                },
                {
                    name: 'service_messages',
                    label: 'heating_service_messages_collection_widget',
                    fields: serviceMessagesValueFields(),
                },
            ],
            visDefaultStyle: {
                width: `${SERVICE_MESSAGES_START_SIZE.width}px`,
                height: `${SERVICE_MESSAGES_START_SIZE.height}px`,
                position: 'relative',
            },
            visDefaultGrid: { columns: 12 },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-service-messages.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingServiceMessagesCollection />, props);
    }
}

export default HeatingServiceMessagesCollectionWidget;
