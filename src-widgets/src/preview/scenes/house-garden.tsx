/**
 * Garten preview fixture.
 *
 * @module preview/scenes/house-garden
 * @remarks
 * Demo story: the garden of a house in the evening at the start size, light on the terrace and along the path, one bed
 * dry, its water off — so the image shows what the widget is for. Other beds (`beds=`, `water=`), Bauformen, times of day, states and sizes are
 * asked for in the address (`preview/houseFixtures`).
 */
import HouseGardenCollection from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollection';
import HouseGardenCollectionWidget from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollectionWidget';
import { HOUSE_GARDEN_START } from '@/widgets/families/house/HouseGardenCollectionWidget/houseGardenPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket, useFinishedPicture } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(HOUSE_GARDEN_START);

const houseGardenScene: PreviewScene = {
    slug: 'house-garden',
    component: HouseGardenCollection,
    widgetClass: HouseGardenCollectionWidget,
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

export default houseGardenScene;
