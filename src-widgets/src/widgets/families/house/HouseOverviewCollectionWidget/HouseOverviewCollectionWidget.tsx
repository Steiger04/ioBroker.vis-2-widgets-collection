/**
 * Haus — the house at a glance: what is open, on or not locked, and smoke before everything else (ADR-0147).
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseOverviewCollection from './HouseOverviewCollection';
import { HOUSE_OVERVIEW_TYPE_NAME, houseOverviewFieldGroups } from './houseOverviewFields';
import { HOUSE_OVERVIEW_START } from './houseOverviewPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseOverviewCollectionWidget extends Generic<WidgetRegistry['tplHouseOverviewCollectionWidget']> {
    /** The Start-Anordnung ({@link HOUSE_OVERVIEW_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = HOUSE_OVERVIEW_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseOverviewCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseOverviewCollectionWidget',
            visWidgetLabel: HOUSE_OVERVIEW_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_OVERVIEW_TYPE_NAME}_help`,
            visOrder: 1,
            visAttrs: houseOverviewFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(HOUSE_OVERVIEW_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-overview.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseOverviewCollection />, props);
    }
}

export default HouseOverviewCollectionWidget;
