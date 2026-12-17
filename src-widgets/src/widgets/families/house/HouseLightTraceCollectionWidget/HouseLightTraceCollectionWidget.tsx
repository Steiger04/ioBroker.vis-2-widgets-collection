/**
 * Lichtspur — the last 24 hours of the house: when light burnt in each room, a window was open and the front door was
 * not locked (ADR-0147).
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollectionWidget
 */

import Generic from '@/core/widget/Generic';
import type { WidgetRegistry } from '@/types';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import { startStyleOf } from '@/widgets/families/shared/startArrangement';

import HouseLightTraceCollection from './HouseLightTraceCollection';
import { HOUSE_LIGHT_TRACE_TYPE_NAME, houseLightTraceFieldGroups } from './houseLightTraceFields';
import { LIGHT_TRACE_START } from './lightTracePlan';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

/**
 * Widget entry (vis-2 runtime).
 *
 * @remarks
 * A type of the house set (`HOUSE_SET`). Its devices stand in the device list of the installation, not in its data,
 * so it names no data point to the host and follows them itself (`widgets/families/house/shared/House`).
 */
class HouseLightTraceCollectionWidget extends Generic<WidgetRegistry['tplHouseLightTraceCollectionWidget']> {
    /** The Start-Anordnung ({@link LIGHT_TRACE_START}): start size and Mini-Dialog size follow from it. */
    static startArrangement = LIGHT_TRACE_START;

    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplHouseLightTraceCollectionWidget',
            ...HOUSE_SET,
            visName: 'HouseLightTraceCollectionWidget',
            visWidgetLabel: HOUSE_LIGHT_TRACE_TYPE_NAME,
            // Palette tooltip and the vis-2 assistant's set listing; the host prefixes it like the label.
            visHelp: `${HOUSE_LIGHT_TRACE_TYPE_NAME}_help`,
            visOrder: 5,
            visAttrs: houseLightTraceFieldGroups(),
            visDefaultStyle: {
                ...startStyleOf(LIGHT_TRACE_START),
                position: 'relative',
            },
            visDefaultGrid: { columns: 'full' },
            visPrev: 'widgets/vis-2-widgets-collection/img/prev-collection-house-light-trace.png',
        };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);

        return this.renderWithProvider(<HouseLightTraceCollection />, props);
    }
}

export default HouseLightTraceCollectionWidget;
