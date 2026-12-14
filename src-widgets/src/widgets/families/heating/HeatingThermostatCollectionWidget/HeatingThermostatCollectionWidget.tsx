/**
 * Raumthermostat — the first heating type (ADR-0118).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/HeatingThermostatCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { THERMOSTAT_TYPE, thermostatBindingFields, thermostatValueFields } from './thermostatFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingThermostatCollection from './HeatingThermostatCollection';
import { THERMOSTAT_START } from '@/widgets/families/heating/shared/thermostatStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), bound per
 * Thermostat-Bedeutung with `soll` as its main Bedeutung (ADR-0119, ADR-0123 Nr. 5). It starts in its
 * Start-Anordnung (Voll, arrangement Groß, {@link THERMOSTAT_START}) at its start size, whatever the
 * view's width (ADR-0122 Nr. 9 and its Nachtrag 2026-11-30); in a grid section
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

    /**
     * The Start-Anordnung ({@link THERMOSTAT_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = THERMOSTAT_START;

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
                        ...familyCommonFields(),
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
                ...startStyleOf(THERMOSTAT_START),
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
