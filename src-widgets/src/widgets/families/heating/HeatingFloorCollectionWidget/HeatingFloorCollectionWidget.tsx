/**
 * Fußbodenheizung — the house type of a floor distributor: its circuits and the Heizzonen they heat
 * (ADR-0118, ADR-0121).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/HeatingFloorCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { FLOOR_HEATING_TYPE, floorHeatingBindingFields, floorHeatingValueFields } from './floorHeatingFields';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingFloorCollection from './HeatingFloorCollection';
import { FLOOR_HEATING_START } from './floorHeatingStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry). Its zones are list
 * entries, each the room-thermostat binding numbered by its entry (`soll3`, `soll3Object`), counted
 * by `eintragAnzahl` (ADR-0121 Nachtrag 2026-11-28): the class reads them up to the counter through
 * the Lese-Naht ({@link HeatingFloorCollectionWidget.dataPickFieldsOf}), so data without objects
 * and mappings — as the assistant writes it — reads and writes like picked data. Its circuits are
 * the flat valve list with their zone and label; they are shown, never written (the actuator's
 * `LEVEL` is writable, a write would override its control). It starts at the start size of its
 * Start-Anordnung ({@link FLOOR_HEATING_START}), where twelve circuits and four zones draw in Voll. In a grid
 * section it takes the section's whole width (`columns: 'full'`, as the Raumübersicht): Voll needs
 * about 714 px for twelve circuits, more than one section column (320–500 px) gives; in a single
 * one it shows what fits there. Its rows come from the start height.
 */
class HeatingFloorCollectionWidget extends Generic<WidgetRegistry['tplHeatingFloorCollectionWidget']> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link FLOOR_HEATING_TYPE}): every Bedeutung of
     * the subset for n = 1 … `eintragAnzahl` and the circuits' Ventilzustand.
     */
    static dataPickFieldsOf = typePickFieldsOf(FLOOR_HEATING_TYPE);

    /**
     * The Start-Anordnung ({@link FLOOR_HEATING_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = FLOOR_HEATING_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingFloorCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingFloorCollectionWidget',
            visWidgetLabel: 'heating_floor_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_floor_collection_widget_help',
            visOrder: 3,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [createAiGuideField('heating_floor_collection_widget_ai_guide'), ...familyCommonFields()],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: floorHeatingBindingFields(),
                },
                {
                    name: 'floor',
                    label: 'heating_floor_collection_widget',
                    fields: floorHeatingValueFields(),
                },
            ],
            visDefaultStyle: {
                ...startStyleOf(FLOOR_HEATING_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-floor.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingFloorCollection />, props);
    }
}

export default HeatingFloorCollectionWidget;
