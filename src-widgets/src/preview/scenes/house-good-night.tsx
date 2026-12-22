/**
 * Gute Nacht preview fixture.
 *
 * @module preview/scenes/house-good-night
 * @remarks
 * Demo story: the house before sleep at the start size — two windows, the front door and three lamps are open, so the
 * moon is a crescent. Other states and sizes are asked for in the address (`preview/houseFixtures`).
 */
import HouseGoodNightCollection from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollection';
import HouseGoodNightCollectionWidget from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollectionWidget';
import { HOUSE_GOOD_NIGHT_START } from '@/widgets/families/house/HouseGoodNightCollectionWidget/houseGoodNightPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket, useFinishedPicture } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(HOUSE_GOOD_NIGHT_START);

const houseGoodNightScene: PreviewScene = {
    slug: 'house-good-night',
    component: HouseGoodNightCollection,
    widgetClass: HouseGoodNightCollectionWidget,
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

export default houseGoodNightScene;
