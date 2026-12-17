/**
 * The house widgets „Haus einrichten“ can show, in the order of the switcher.
 *
 * @module widgets/families/house/shared/setup/housePreviews
 * @remarks
 * One row per widget type. Its content is the one the canvas shows: it reads `useHouse` and the runtime context,
 * so it cannot tell the preview from the canvas.
 */
import type { ComponentType } from 'react';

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
}

/** The widgets of the preview. */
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
    },
];
