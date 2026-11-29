/**
 * Raumübersicht — the house type that shows every Heizzone (ADR-0118, ADR-0121).
 *
 * @module HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollectionWidget
 */

import type { WidgetRegistry } from '../types';
import Generic from '../Generic';
import { createAiGuideField } from '../lib/fieldFactories';
import { heatingCommonFields } from '../lib/heating/heatingCommonFields';
import { HEATING_SET } from '../lib/heating/heatingSet';
import { numberedMeaningPickFields } from '../lib/heating/meaningPick';
import { withValveStatePickFields } from '../lib/heating/valveListShape';
import {
    ROOM_OVERVIEW_ENTRIES,
    roomOverviewBindingFields,
    roomOverviewValueFields,
} from '../lib/heating/roomOverviewFields';

import HeatingRoomOverviewCollection from './HeatingRoomOverviewCollection';
import { ROOM_OVERVIEW_START_SIZE } from './roomOverviewStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry). Its list entries are
 * Heizzonen, each the room-thermostat binding numbered by its entry (`soll3`, `soll3Object`),
 * counted by `eintragAnzahl` (ADR-0121 Nachtrag 2026-11-28): the class reads them up to the counter
 * through the Lese-Naht ({@link HeatingRoomOverviewCollectionWidget.dataPickFieldsOf}), so data
 * without objects and mappings — as the assistant writes it — reads and writes like picked data.
 * It starts at its Voll design size plus the standard Inhaltsabstand in px, where six entries draw in
 * three columns. In a grid section it takes the section's whole width (`columns: 'full'`): the host
 * gives a section 12 columns per section column it spans and caps a widget's columns at that, so
 * only a section spanning several section columns (each 320–500 px) gives it room for more than one
 * card column in Voll; in a single one it shows what fits there. Its rows come from the start
 * height (no `visDefaultGrid.rows`: the assistant inserts with `visDefaultStyle` only).
 */
class HeatingRoomOverviewCollectionWidget extends Generic<WidgetRegistry['tplHeatingRoomOverviewCollectionWidget']> {
    /**
     * The Lese-Naht of the entries: every Bedeutung of the subset for n = 1 … `eintragAnzahl`, from
     * the list declaration the fields are built from; and the valves' Ventilzustand.
     */
    static dataPickFieldsOf = withValveStatePickFields(numberedMeaningPickFields(ROOM_OVERVIEW_ENTRIES));

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingRoomOverviewCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingRoomOverviewCollectionWidget',
            visWidgetLabel: 'heating_room_overview_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_room_overview_collection_widget_help',
            visOrder: 2,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('heating_room_overview_collection_widget_ai_guide'),
                        ...heatingCommonFields(),
                    ],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: roomOverviewBindingFields(),
                },
                {
                    name: 'room_overview',
                    label: 'heating_room_overview_collection_widget',
                    fields: roomOverviewValueFields(),
                },
            ],
            visDefaultStyle: {
                width: `${ROOM_OVERVIEW_START_SIZE.width}px`,
                height: `${ROOM_OVERVIEW_START_SIZE.height}px`,
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-room-overview.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingRoomOverviewCollection />, props);
    }
}

export default HeatingRoomOverviewCollectionWidget;
