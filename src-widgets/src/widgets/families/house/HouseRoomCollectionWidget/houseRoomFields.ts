/**
 * The fields of the widget „Raum“.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/houseRoomFields
 * @remarks
 * The devices are no fields: they stand in the device list of the installation (ADR-0147), and the first field opens
 * the window that sets it up. Stored in user projects from the first release on: `raum`, the id of the room in that
 * list, and `bezeichnung`, `ansicht` and `inhaltsabstand`, as in the other families.
 */
import { createAiGuideField } from '@/core/fields/fieldFactories';
import { locationNoteField } from '@/widgets/families/house/shared/locationNote';
import { houseSetupField } from '@/widgets/families/house/shared/setup/houseSetupField';
import { familyCommonFields } from '@/widgets/families/shared/familyCommonFields';
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';

import { roomField } from './RoomField';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const HOUSE_ROOM_TYPE_NAME = 'house_room_collection_widget';

/**
 * The panel groups of the widget „Raum“.
 *
 * @returns `common` and `house`.
 */
export function houseRoomFieldGroups(): RxWidgetInfoGroup[] {
    return [
        {
            name: 'common',
            // The KI-Leitfaden leads the field list the assistant reads; the panel never shows it.
            fields: [createAiGuideField(`${HOUSE_ROOM_TYPE_NAME}_ai_guide`), ...familyCommonFields()],
        },
        {
            name: 'house',
            label: HOUSE_ROOM_TYPE_NAME,
            fields: [
                houseSetupField(),
                roomField(),
                { name: 'bezeichnung', type: 'text', label: 'house_bezeichnung' },
                viewField(),
                contentInsetField(),
                locationNoteField(),
            ],
        },
    ];
}
