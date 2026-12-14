/**
 * Boost und Urlaub — a Heizzone's Boost and Urlaub, started and planned (ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollectionWidget
 */

import type { WidgetRegistry } from '@/types';
import Generic from '@/core/widget/Generic';
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { BOOST_HOLIDAY_TYPE, boostHolidayBindingFields, boostHolidayValueFields } from './boostHolidayFields';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';
import { typePickFieldsOf } from '@/widgets/families/heating/shared/typeDeclaration';

import HeatingBoostHolidayCollection from './HeatingBoostHolidayCollection';
import { BOOST_HOLIDAY_START } from './boostHolidayStages';

import type { RxWidgetInfo, RxRenderWidgetProps } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the heating set (`HEATING_SET`, second `common.visWidgets` entry), bound per Heizzone with
 * `soll` as its main Bedeutung (ADR-0118 Nachtrag 2026-11-29). It starts at the start size of its
 * Start-Anordnung (both surfaces side by side, {@link BOOST_HOLIDAY_START}); in a grid section it takes the section's whole width, as the
 * Raumübersicht: its two surfaces side by side need more than one section column.
 */
class HeatingBoostHolidayCollectionWidget extends Generic<WidgetRegistry['tplHeatingBoostHolidayCollectionWidget']> {
    /**
     * The Lese-Naht built from the data, as the type declaration says ({@link BOOST_HOLIDAY_TYPE}): the valves'
     * Ventilzustand `ventilZustand{m}` for m = 1 … `ventilAnzahl`, so a bare id — as the assistant
     * writes it — reads like a pick and its fault reaches the Hinweiszeile.
     */
    static dataPickFieldsOf = typePickFieldsOf(BOOST_HOLIDAY_TYPE);

    /**
     * The Start-Anordnung ({@link BOOST_HOLIDAY_START}): the start size the widget is inserted with and its
     * Mini-Dialog's size follow from it (ADR-0122 Nachtrag 2026-11-30, K2).
     */
    static startArrangement = BOOST_HOLIDAY_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHeatingBoostHolidayCollectionWidget',
            ...HEATING_SET,
            visName: 'HeatingBoostHolidayCollectionWidget',
            visWidgetLabel: 'heating_boost_holiday_collection_widget',
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: 'heating_boost_holiday_collection_widget_help',
            visOrder: 4,
            visAttrs: [
                {
                    name: 'common',
                    // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
                    fields: [
                        createAiGuideField('heating_boost_holiday_collection_widget_ai_guide'),
                        ...familyCommonFields(),
                    ],
                },
                {
                    name: 'binding',
                    label: 'heating_group_binding',
                    fields: boostHolidayBindingFields(),
                },
                {
                    name: 'boost_holiday',
                    label: 'heating_boost_holiday_collection_widget',
                    fields: boostHolidayValueFields(),
                },
            ],
            visDefaultStyle: {
                ...startStyleOf(BOOST_HOLIDAY_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-heating-boost-holiday.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HeatingBoostHolidayCollection />, props);
    }
}

export default HeatingBoostHolidayCollectionWidget;
