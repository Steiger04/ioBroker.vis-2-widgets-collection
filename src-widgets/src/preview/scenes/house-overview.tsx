/**
 * Haus preview fixture.
 *
 * @module preview/scenes/house-overview
 * @remarks
 * Demo story: an evening at home at the start size — light in the kitchen, the study and the laundry, the bedroom
 * window open, the bathroom's tilted, the front door not locked yet — so the image shows what the widget is for. The
 * other Bauformen, times of day and states are asked for in the address (`preview/houseFixtures`).
 */
import HouseOverviewCollection from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollection';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import { HOUSE_OVERVIEW_START } from '@/widgets/families/house/HouseOverviewCollectionWidget/houseOverviewPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket, useFinishedPicture } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(HOUSE_OVERVIEW_START);

const houseOverviewScene: PreviewScene = {
    slug: 'house-overview',
    component: HouseOverviewCollection,
    widgetClass: HouseOverviewCollectionWidget,
    size: { width: Number(asked.get('width')) || start.width, height: Number(asked.get('height')) || start.height },
    now: HOUSE_NOW,
    useCompletion: useFinishedPicture,
    context: {
        widget: { data: { ...PREVIEW_FRAME, ansicht: asked.get('view') ?? 'voll' }, style: {} },
        values: {},
        socket: houseSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default houseOverviewScene;
