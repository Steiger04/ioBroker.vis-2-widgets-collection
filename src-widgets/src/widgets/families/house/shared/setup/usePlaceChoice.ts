/**
 * Giving the open room its Platz in the preview of „Haus einrichten“: the free ones take it, and a line says so.
 *
 * @module widgets/families/house/shared/setup/usePlaceChoice
 */
import { useMemo } from 'react';

import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import { BUILDING_PLANS, roomsByPlace } from '../drawing/places';
import type { Vacancy } from '../HouseOperation';
import { roomEntriesOf } from './houseDraft';
import { placeName } from './placeNames';
import { placeOf, withRoomAt } from './placement';
import type { EditHouse } from './useHouseSetup';
import type { OfferedRooms } from './useOfferedRooms';

/** What the choice goes by. */
interface PlaceChoiceOptions {
    /** The working copy as it is shown. */
    readonly list: DeviceList;
    /** The rooms of ioBroker. */
    readonly offered: OfferedRooms;
    /** The id of the open room. */
    readonly open: string | undefined;
    readonly edit: EditHouse;
}

/**
 * The choice for the open room.
 *
 * @param options - What it goes by.
 * @param options.list - The working copy as it is shown.
 * @param options.offered - The rooms of ioBroker.
 * @param options.open - The id of the open room.
 * @param options.edit - Changes the working copy.
 * @returns What stands at the free places while the room has none, and what is to say below the preview; nothing
 *   while there is no picture.
 */
export function usePlaceChoice({ list, offered, open, edit }: PlaceChoiceOptions): {
    readonly vacancy?: Vacancy;
    readonly note?: string;
} {
    return useMemo(() => {
        if (list.devices.length === 0) {
            return {};
        }
        const room = open
            ? roomEntriesOf(list, Array.isArray(offered) ? offered : []).find(entry => entry.room?.id === open)?.room
            : undefined;
        if (!room || placeOf(list, room.id) !== undefined) {
            return { note: `${translate('house_setup_preview_note')} ${translate('house_setup_tip_room')}` };
        }
        if (roomsByPlace(list).size >= BUILDING_PLANS[list.building].places.length) {
            return { note: translate('house_setup_tip_full', room.name) };
        }
        return {
            note: translate('house_setup_tip_free', room.name),
            vacancy: {
                label: translate('house_setup_free'),
                says: place => translate('house_setup_place_free', placeName(place)),
                hint: translate('house_setup_place_here', room.name),
                take: place => edit(current => withRoomAt(current, list, room, place)),
            },
        };
    }, [list, offered, open, edit]);
}
