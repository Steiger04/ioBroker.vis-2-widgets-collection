/**
 * Raum — one room of the house as its window: light, how open it is, smoke, the temperature, and one switch for all its
 * lamps (ADR-0147).
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseRoomCollection from './HouseRoomCollection';
import { HOUSE_ROOM_TYPE_NAME, houseRoomFieldGroups } from './houseRoomFields';
import { ROOM_START } from './roomPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`). Its data say
 * which room it shows, by the room's id.
 */
class HouseRoomCollectionWidget extends Generic<WidgetRegistry['tplHouseRoomCollectionWidget']> {
    /** The Start-Anordnung ({@link ROOM_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = ROOM_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseRoomCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseRoomCollectionWidget',
            visWidgetLabel: HOUSE_ROOM_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_ROOM_TYPE_NAME}_help`,
            visOrder: 2,
            visAttrs: houseRoomFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(ROOM_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-room.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseRoomCollection />, props);
    }
}

export default HouseRoomCollectionWidget;
