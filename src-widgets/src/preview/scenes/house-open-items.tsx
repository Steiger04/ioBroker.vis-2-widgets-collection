/**
 * Noch offen preview fixture.
 *
 * @module preview/scenes/house-open-items
 * @remarks
 * Demo story: the evening of the house (`preview/houseFixtures`) as its list at the start size — two windows, the front
 * door and three lamps, one of them since yesterday — so the image shows what the widget is for.
 */
import HouseOpenItemsCollection from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollection';
import HouseOpenItemsCollectionWidget from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollectionWidget';
import { HOUSE_OPEN_ITEMS_START } from '@/widgets/families/house/HouseOpenItemsCollectionWidget/openItemsPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(HOUSE_OPEN_ITEMS_START);

const houseOpenItemsScene: PreviewScene = {
    slug: 'house-open-items',
    component: HouseOpenItemsCollection,
    widgetClass: HouseOpenItemsCollectionWidget,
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

export default houseOpenItemsScene;
