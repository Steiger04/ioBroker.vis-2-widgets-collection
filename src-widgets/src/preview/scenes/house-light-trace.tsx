/**
 * Lichtspur preview fixture.
 *
 * @module preview/scenes/house-light-trace
 * @remarks
 * Demo story: a day at home, seen in the late evening at the start size. The other times of day, states and sizes are
 * asked for in the address (`preview/houseFixtures`).
 */
import HouseLightTraceCollection from '@/widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollection';
import HouseLightTraceCollectionWidget from '@/widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollectionWidget';
import { LIGHT_TRACE_START } from '@/widgets/families/house/HouseLightTraceCollectionWidget/lightTracePlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(LIGHT_TRACE_START);

const houseLightTraceScene: PreviewScene = {
    slug: 'house-light-trace',
    component: HouseLightTraceCollection,
    widgetClass: HouseLightTraceCollectionWidget,
    size: { width: Number(asked.get('width')) || start.width, height: Number(asked.get('height')) || start.height },
    now: HOUSE_NOW,
    context: {
        widget: { data: { ...PREVIEW_FRAME, ansicht: asked.get('view') ?? 'voll' }, style: {} },
        values: {},
        socket: houseSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default houseLightTraceScene;
