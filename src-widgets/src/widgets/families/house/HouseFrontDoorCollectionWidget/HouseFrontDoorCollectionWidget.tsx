/**
 * Haustür — the front door and whether one can go: what is still open, the button that turns the lamps off and then
 * locks the door, and smoke before everything else (ADR-0147).
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseFrontDoorCollection from './HouseFrontDoorCollection';
import { HOUSE_FRONT_DOOR_TYPE_NAME, houseFrontDoorFieldGroups } from './frontDoorFields';
import { HOUSE_FRONT_DOOR_START } from './frontDoorPlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseFrontDoorCollectionWidget extends Generic<WidgetRegistry['tplHouseFrontDoorCollectionWidget']> {
    /** The Start-Anordnung ({@link HOUSE_FRONT_DOOR_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = HOUSE_FRONT_DOOR_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseFrontDoorCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseFrontDoorCollectionWidget',
            visWidgetLabel: HOUSE_FRONT_DOOR_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_FRONT_DOOR_TYPE_NAME}_help`,
            visOrder: 3,
            visAttrs: houseFrontDoorFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(HOUSE_FRONT_DOOR_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 12 },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-front-door.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseFrontDoorCollection />, props);
    }
}

export default HouseFrontDoorCollectionWidget;
