/**
 * Haustür preview fixture.
 *
 * @module preview/scenes/house-front-door
 * @remarks
 * Demo story: somebody goes while two windows are open and three lamps burn (`preview/houseFixtures`), at the start
 * size. The other times of day, states and sizes are asked for in the address.
 */
import HouseFrontDoorCollection from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollection';
import HouseFrontDoorCollectionWidget from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollectionWidget';
import { HOUSE_FRONT_DOOR_START } from '@/widgets/families/house/HouseFrontDoorCollectionWidget/frontDoorPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket, useFinishedPicture } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(HOUSE_FRONT_DOOR_START);

const houseFrontDoorScene: PreviewScene = {
    slug: 'house-front-door',
    component: HouseFrontDoorCollection,
    widgetClass: HouseFrontDoorCollectionWidget,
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

export default houseFrontDoorScene;
