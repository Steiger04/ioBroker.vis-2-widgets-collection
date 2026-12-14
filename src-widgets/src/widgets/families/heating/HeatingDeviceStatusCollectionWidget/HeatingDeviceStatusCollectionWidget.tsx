/**
 * Gerätestatus — one device with its condition (ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import {
    DEVICE_STATUS_TYPE,
    deviceStatusBindingFields,
    deviceStatusCentralFields,
    deviceStatusValueFields,
} from './deviceStatusFields';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingDeviceStatusCollection from './HeatingDeviceStatusCollection';
import { DEVICE_STATUS_START } from '@/widgets/families/heating/shared/deviceStatusStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), bound per device with
 * `erreichbarkeit` as its main Bedeutung (ADR-0118 Nachtrag 2026-11-29). It starts at the start size of its
 * Start-Anordnung (Voll, {@link DEVICE_STATUS_START}); in a grid section it takes one section
 * column, as the Raumthermostat.
 */
class HeatingDeviceStatusCollectionWidget extends Generic<WidgetRegistry['tplHeatingDeviceStatusCollectionWidget']> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link DEVICE_STATUS_TYPE}): the valves'
     * Ventilzustand `ventilZustand{m}` for m = 1 … `ventilAnzahl`, so a bare id — as the assistant
     * writes it — reads like a pick. The Bedeutungen read through their declared id fields.
     */
    static dataPickFieldsOf = typePickFieldsOf(DEVICE_STATUS_TYPE);

    /**
     * The Start-Anordnung ({@link DEVICE_STATUS_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = DEVICE_STATUS_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingDeviceStatusCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingDeviceStatusCollectionWidget',
            visWidgetLabel: 'heating_device_status_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_device_status_collection_widget_help',
            visOrder: 6,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('heating_device_status_collection_widget_ai_guide'),
                        ...familyCommonFields(),
                    ],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: deviceStatusBindingFields(),
                },
                {
                    name: 'central_service_messages',
                    label: 'heating_group_zusatz',
                    fields: deviceStatusCentralFields(),
                },
                {
                    name: 'device_status',
                    label: 'heating_device_status_collection_widget',
                    fields: deviceStatusValueFields(),
                },
            ],
            visDefaultStyle: {
                ...startStyleOf(DEVICE_STATUS_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 12 },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-device-status.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingDeviceStatusCollection />, props);
    }
}

export default HeatingDeviceStatusCollectionWidget;
