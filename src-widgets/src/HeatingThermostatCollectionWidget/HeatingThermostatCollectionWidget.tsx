/**
 * Raumthermostat — the first heating type (ADR-0118).
 *
 * @module HeatingThermostatCollectionWidget/HeatingThermostatCollectionWidget
 */

import type { WidgetRegistry } from '../types';
import Generic from '../Generic';
import { createAiGuideField } from '../lib/fieldFactories';
import { heatingCommonFields } from '../lib/heating/heatingCommonFields';
import { THERMOSTAT_TYPE, thermostatBindingFields, thermostatValueFields } from '../lib/heating/thermostatFields';
import { HEATING_SET } from '../lib/heating/heatingSet';
import { typePickFieldsOf } from '../lib/heating/typeDeclaration';

import HeatingThermostatCollection from './HeatingThermostatCollection';
import { THERMOSTAT_START_SIZE } from './thermostatStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), bound per
 * Thermostat-Bedeutung with `soll` as its main Bedeutung (ADR-0119, ADR-0123 Nr. 5). It starts in its
 * Voll stage at a fixed 440 × 700 px, whatever the view's width (ADR-0122 Nr. 9 and its Nachtrag
 * 2026-11-27: room for the standard Inhaltsabstand); in a grid section
 * it takes one section column and the rows of that height — no `visDefaultGrid.rows`, since the
 * assistant inserts with `visDefaultStyle` only.
 */
class HeatingThermostatCollectionWidget extends Generic<WidgetRegistry['tplHeatingThermostatCollectionWidget']> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link THERMOSTAT_TYPE}): the valves'
     * Ventilzustand `ventilZustand{m}` for m = 1 … `ventilAnzahl`, so a bare id — as the assistant
     * writes it — reads like a pick.
     */
    static dataPickFieldsOf = typePickFieldsOf(THERMOSTAT_TYPE);

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingThermostatCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingThermostatCollectionWidget',
            visWidgetLabel: 'heating_thermostat_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_thermostat_collection_widget_help',
            visOrder: 1,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('heating_thermostat_collection_widget_ai_guide'),
                        ...heatingCommonFields(),
                    ],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: thermostatBindingFields(),
                },
                {
                    name: 'thermostat',
                    label: 'heating_group_thermostat',
                    fields: thermostatValueFields(),
                },
            ],
            visDefaultStyle: {
                width: `${THERMOSTAT_START_SIZE.width}px`,
                height: `${THERMOSTAT_START_SIZE.height}px`,
                position: 'relative',
            },
            visDefaultGrid: { columns: 12 },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-thermostat.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingThermostatCollection />, props);
    }
}

export default HeatingThermostatCollectionWidget;
