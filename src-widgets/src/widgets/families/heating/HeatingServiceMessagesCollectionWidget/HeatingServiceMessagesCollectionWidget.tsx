/**
 * Servicemeldungen — the active Meldungen of a list of devices (ADR-0118 Nachtrag 2026-11-29, ADR-0121).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { centralServiceMessagesFields } from '@/widgets/families/heating/shared/centralServiceMessagesFields';
import {
    SERVICE_MESSAGES_TYPE,
    serviceMessagesBindingFields,
    serviceMessagesValueFields,
} from '@/widgets/families/heating/shared/serviceMessagesFields';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingServiceMessagesCollection from './HeatingServiceMessagesCollection';
import { SERVICE_MESSAGES_START } from './serviceMessagesStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), a Haus-Typ whose
 * entries are devices counted by `eintragAnzahl`, each with `erreichbarkeit{n}` as its main Bedeutung
 * (ADR-0118 Nachtrag 2026-11-29, ADR-0121): the class reads them up to the counter through the
 * Lese-Naht ({@link HeatingServiceMessagesCollectionWidget.dataPickFieldsOf}), so data without
 * objects and mappings — as the assistant writes it — reads like picked data. It starts at the start size of its
 * Start-Anordnung (Voll, {@link SERVICE_MESSAGES_START}); in a grid section it takes one section column, as the Raumthermostat.
 */
class HeatingServiceMessagesCollectionWidget extends Generic<
    WidgetRegistry['tplHeatingServiceMessagesCollectionWidget']
> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link SERVICE_MESSAGES_TYPE}): every Bedeutung of
     * the device subset for n = 1 … `eintragAnzahl` and the valves' Ventilzustand.
     */
    static dataPickFieldsOf = typePickFieldsOf(SERVICE_MESSAGES_TYPE);

    /**
     * The Start-Anordnung ({@link SERVICE_MESSAGES_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = SERVICE_MESSAGES_START;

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
                        ...familyCommonFields(),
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
                ...startStyleOf(SERVICE_MESSAGES_START),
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
