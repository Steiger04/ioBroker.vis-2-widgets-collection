/**
 * Garten — the beds with the moisture of their soil, the dry ones first, and the light outside (ADR-0147).
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseGardenCollection from './HouseGardenCollection';
import { HOUSE_GARDEN_TYPE_NAME, houseGardenFieldGroups } from './houseGardenFields';
import { HOUSE_GARDEN_START } from './houseGardenPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseGardenCollectionWidget extends Generic<WidgetRegistry['tplHouseGardenCollectionWidget']> {
    /** The Start-Anordnung ({@link HOUSE_GARDEN_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = HOUSE_GARDEN_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseGardenCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseGardenCollectionWidget',
            visWidgetLabel: HOUSE_GARDEN_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_GARDEN_TYPE_NAME}_help`,
            visOrder: 7,
            visAttrs: houseGardenFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(HOUSE_GARDEN_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-garden.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseGardenCollection />, props);
    }
}

export default HouseGardenCollectionWidget;
