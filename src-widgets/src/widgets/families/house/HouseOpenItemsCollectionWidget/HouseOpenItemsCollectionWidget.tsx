/**
 * Noch offen — the list of what is open, on or not locked, each with since when, and smoke before everything else
 * (ADR-0147).
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseOpenItemsCollection from './HouseOpenItemsCollection';
import { HOUSE_OPEN_ITEMS_TYPE_NAME, houseOpenItemsFieldGroups } from './openItemsFields';
import { HOUSE_OPEN_ITEMS_START } from './openItemsPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseOpenItemsCollectionWidget extends Generic<WidgetRegistry['tplHouseOpenItemsCollectionWidget']> {
    /** The Start-Anordnung ({@link HOUSE_OPEN_ITEMS_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = HOUSE_OPEN_ITEMS_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseOpenItemsCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseOpenItemsCollectionWidget',
            visWidgetLabel: HOUSE_OPEN_ITEMS_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_OPEN_ITEMS_TYPE_NAME}_help`,
            visOrder: 6,
            visAttrs: houseOpenItemsFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(HOUSE_OPEN_ITEMS_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 12 },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-open-items.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseOpenItemsCollection />, props);
    }
}

export default HouseOpenItemsCollectionWidget;
