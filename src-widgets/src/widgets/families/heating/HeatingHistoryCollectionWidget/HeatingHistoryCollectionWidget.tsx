/**
 * Verlauf — a Heizzone's Ist, Soll and valve from the Aufzeichnung (ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { HISTORY_TYPE, historyBindingFields, historyValueFields } from './historyFields';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingHistoryCollection from './HeatingHistoryCollection';
import { HISTORY_START } from './historyStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), bound per Heizzone with
 * `ist` as its main Bedeutung (ADR-0118 Nachtrag 2026-11-29). It starts at the start size of its
 * Start-Anordnung (Voll, {@link HISTORY_START}); in a grid section it takes the section's whole width, as the
 * Raumübersicht: its chart needs more than one section column.
 */
class HeatingHistoryCollectionWidget extends Generic<WidgetRegistry['tplHeatingHistoryCollectionWidget']> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link HISTORY_TYPE}): none — its
     * Bedeutungen read through their declared id fields, its valves carry no Ventilzustand.
     */
    static dataPickFieldsOf = typePickFieldsOf(HISTORY_TYPE);

    /**
     * The Start-Anordnung ({@link HISTORY_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = HISTORY_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingHistoryCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingHistoryCollectionWidget',
            visWidgetLabel: 'heating_history_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_history_collection_widget_help',
            visOrder: 5,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('heating_history_collection_widget_ai_guide'), ...familyCommonFields()],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: historyBindingFields(),
                },
                {
                    name: 'history',
                    label: 'heating_history_collection_widget',
                    fields: historyValueFields(),
                },
            ],
            visDefaultStyle: {
                ...startStyleOf(HISTORY_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-history.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingHistoryCollection />, props);
    }
}

export default HeatingHistoryCollectionWidget;
