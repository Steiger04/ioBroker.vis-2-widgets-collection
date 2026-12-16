/**
 * The field „Platz im Haus“ of a room: the Plätze of the Bauform, each free or with the room that stands there.
 *
 * @module widgets/families/house/shared/setup/PlaceField
 */
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { NO_PLACE, type DeviceList, type HouseRoom } from '../deviceList';
import { BUILDING_PLANS, roomsByPlace } from '../drawing/places';
import { placeName } from './placeNames';
import { placeOf, withRoomAt } from './placement';
import SetupField from './SetupField';
import type { EditHouse } from './useHouseSetup';

/** Props of {@link PlaceField}. */
export interface PlaceFieldProps {
    /** The working copy as it is shown. */
    readonly list: DeviceList;
    readonly room: HouseRoom;
    readonly edit: EditHouse;
}

/**
 * The field. A Platz that is taken makes the two rooms change places.
 *
 * @param props - Component props, see {@link PlaceFieldProps}.
 * @param props.list - The working copy as it is shown.
 * @param props.room - The room.
 * @param props.edit - Changes the working copy.
 * @returns The field.
 */
export default function PlaceField({ list, room, edit }: PlaceFieldProps): ReactElement {
    const rooms = roomsByPlace(list);
    return (
        <SetupField
            label={translate('house_setup_place')}
            value={placeOf(list, room.id) ?? NO_PLACE}
            options={[
                [NO_PLACE, translate('house_setup_place_none')],
                ...BUILDING_PLANS[list.building].places.map(({ id }) => {
                    const there = rooms.get(id);
                    const name = placeName(id);
                    return [
                        id,
                        !there
                            ? translate('house_setup_place_free', name)
                            : there.id === room.id
                              ? name
                              : translate('house_setup_place_taken', name, there.name),
                    ] as const;
                }),
            ]}
            onChange={place => edit(current => withRoomAt(current, list, room, place))}
        />
    );
}
