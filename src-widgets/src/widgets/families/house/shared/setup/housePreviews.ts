/**
 * The house widgets „Haus einrichten“ can show, in the order of the switcher.
 *
 * @module widgets/families/house/shared/setup/housePreviews
 * @remarks
 * One row per widget type. Its content is the one the canvas shows: it reads `useHouse` and the runtime context,
 * so it cannot tell the preview from the canvas.
 */
import type { ComponentType } from 'react';

import { HOUSE_GARDEN_TYPE_NAME } from '@/widgets/families/house/HouseGardenCollectionWidget/houseGardenFields';
import { HOUSE_GARDEN_START } from '@/widgets/families/house/HouseGardenCollectionWidget/houseGardenPlan';
import HouseGardenContent from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenContent';
import { HOUSE_GOOD_NIGHT_TYPE_NAME } from '@/widgets/families/house/HouseGoodNightCollectionWidget/houseGoodNightFields';
import { HOUSE_GOOD_NIGHT_START } from '@/widgets/families/house/HouseGoodNightCollectionWidget/houseGoodNightPlan';
import HouseGoodNightContent from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightContent';
import { HOUSE_FRONT_DOOR_TYPE_NAME } from '@/widgets/families/house/HouseFrontDoorCollectionWidget/frontDoorFields';
import { HOUSE_FRONT_DOOR_START } from '@/widgets/families/house/HouseFrontDoorCollectionWidget/frontDoorPlan';
import HouseFrontDoorContent from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorContent';
import HouseOpenItemsContent from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsContent';
import { HOUSE_OPEN_ITEMS_TYPE_NAME } from '@/widgets/families/house/HouseOpenItemsCollectionWidget/openItemsFields';
import { HOUSE_OPEN_ITEMS_START } from '@/widgets/families/house/HouseOpenItemsCollectionWidget/openItemsPlan';
import HouseOverviewContent from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewContent';
import { HOUSE_OVERVIEW_TYPE_NAME } from '@/widgets/families/house/HouseOverviewCollectionWidget/houseOverviewFields';
import { HOUSE_OVERVIEW_START } from '@/widgets/families/house/HouseOverviewCollectionWidget/houseOverviewPlan';
import HouseRoomContent from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomContent';
import { HOUSE_ROOM_TYPE_NAME } from '@/widgets/families/house/HouseRoomCollectionWidget/houseRoomFields';
import { ROOM_START } from '@/widgets/families/house/HouseRoomCollectionWidget/roomPlan';

/** A house widget in the preview. */
export interface HousePreviewRow {
    readonly id: string;
    /** The key of its name. */
    readonly label: string;
    readonly Content: ComponentType;
    /** The size it is shown in, where there is room (px). */
    readonly size: { readonly width: number; readonly height: number };
    /** Whether it shows the one room that is open in the window. */
    readonly showsOpenRoom?: boolean;
}

/** The widgets of the preview; the first is the one with the picture of the house. */
export const HOUSE_PREVIEWS: readonly HousePreviewRow[] = [
    {
        id: 'overview',
        label: HOUSE_OVERVIEW_TYPE_NAME,
        Content: HouseOverviewContent,
        size: HOUSE_OVERVIEW_START.size,
    },
    {
        id: 'room',
        label: HOUSE_ROOM_TYPE_NAME,
        Content: HouseRoomContent,
        size: ROOM_START.size,
        showsOpenRoom: true,
    },
    {
        id: 'openItems',
        label: HOUSE_OPEN_ITEMS_TYPE_NAME,
        Content: HouseOpenItemsContent,
        size: HOUSE_OPEN_ITEMS_START.size,
    },
    {
        id: 'goodNight',
        label: HOUSE_GOOD_NIGHT_TYPE_NAME,
        Content: HouseGoodNightContent,
        size: HOUSE_GOOD_NIGHT_START.size,
    },
    {
        id: 'frontDoor',
        label: HOUSE_FRONT_DOOR_TYPE_NAME,
        Content: HouseFrontDoorContent,
        size: HOUSE_FRONT_DOOR_START.size,
    },
    {
        id: 'garden',
        label: HOUSE_GARDEN_TYPE_NAME,
        Content: HouseGardenContent,
        size: HOUSE_GARDEN_START.size,
    },
];
