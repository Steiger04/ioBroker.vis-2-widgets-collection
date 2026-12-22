/**
 * Raum preview fixture.
 *
 * @module preview/scenes/house-room
 * @remarks
 * Demo story: the bedroom in the late evening at the start size, its window open and its light on. Another room
 * (`room=<id>`), without light (`lit=`), times of day, states and sizes are asked for in the address
 * (`preview/houseFixtures`).
 */
import HouseRoomCollection from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollection';
import HouseRoomCollectionWidget from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollectionWidget';
import { ROOM_START } from '@/widgets/families/house/HouseRoomCollectionWidget/roomPlan';
import { PREVIEW_FRAME, previewSizeOf } from '../heatingFixtures';
import { HOUSE_NOW, houseSocket, useFinishedPicture } from '../houseFixtures';

import type { PreviewScene } from '../types';

const asked = new URLSearchParams(location.search);
const start = previewSizeOf(ROOM_START);

const houseRoomScene: PreviewScene = {
    slug: 'house-room',
    component: HouseRoomCollection,
    widgetClass: HouseRoomCollectionWidget,
    size: { width: Number(asked.get('width')) || start.width, height: Number(asked.get('height')) || start.height },
    now: HOUSE_NOW,
    useCompletion: useFinishedPicture,
    context: {
        widget: {
            data: { ...PREVIEW_FRAME, ansicht: asked.get('view') ?? 'voll', raum: asked.get('room') ?? 'bedroom' },
            style: {},
        },
        values: {},
        socket: houseSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default houseRoomScene;
