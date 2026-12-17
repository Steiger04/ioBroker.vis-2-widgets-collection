/**
 * Gute Nacht — the last look before sleep: a moon that gets fuller the less is open, and a tap on it that turns off the
 * lights and locks the front door (ADR-0147).
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseGoodNightCollection from './HouseGoodNightCollection';
import { HOUSE_GOOD_NIGHT_TYPE_NAME, houseGoodNightFieldGroups } from './houseGoodNightFields';
import { HOUSE_GOOD_NIGHT_START } from './houseGoodNightPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseGoodNightCollectionWidget extends Generic<WidgetRegistry['tplHouseGoodNightCollectionWidget']> {
    /** The Start-Anordnung ({@link HOUSE_GOOD_NIGHT_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = HOUSE_GOOD_NIGHT_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseGoodNightCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseGoodNightCollectionWidget',
            visWidgetLabel: HOUSE_GOOD_NIGHT_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_GOOD_NIGHT_TYPE_NAME}_help`,
            visOrder: 4,
            visAttrs: houseGoodNightFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(HOUSE_GOOD_NIGHT_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-good-night.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseGoodNightCollection />, props);
    }
}

export default HouseGoodNightCollectionWidget;
