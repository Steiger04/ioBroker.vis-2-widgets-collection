/**
 * The picture of one room: its window in its wall, or the place it has outside — with its light, how open it is, smoke,
 * and what it is like outside.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/RoomPicture
 * @remarks
 * Fills the positioned element around it: window or place as large as they fit, what is around them to every edge. The
 * window is the one of the family (`RoomWindow`), what is seen behind it follows the place of the room in the drawn
 * house; a room without one has the window of a living room. A terrace, a balcony and a garden are seen from outside
 * (`OutdoorView`). Read aloud it is one picture, in the words of the drawn house (`roomTexts`); of a place outside it
 * says which it is. Nothing in it is tapped: the light has its switch beside it.
 *
 * Over it lies the gerechnetes Bild, where there is one (`RenderedRoom`).
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { DeviceList, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { filterOf } from '@/widgets/families/house/shared/drawing/DrawingStage';
import { UnderTheSky, useLightOutside } from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { describeOutside, describePlace } from '@/widgets/families/house/shared/drawing/pictureDescription';
import {
    isOutdoors,
    placeOf,
    type Interior,
    type OutdoorArea,
    type WindowShape,
} from '@/widgets/families/house/shared/drawing/places';
import RoomWindow from '@/widgets/families/house/shared/drawing/RoomWindow';
import Wall from '@/widgets/families/house/shared/drawing/Wall';
import { outsideText } from '@/widgets/families/house/shared/outsideTexts';
import { DRAWN_ROOM_VIEW, IN_WOOD, ROOM_WINDOW } from '@/widgets/families/house/shared/rendering/roomInSpace';
import { roomOutdoorsSceneOf, roomWindowSceneOf } from '@/widgets/families/house/shared/rendering/roomScene';
import type { RoomGarden } from '@/widgets/families/house/shared/roomGarden';
import type { RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';
import { placeName } from '@/widgets/families/house/shared/setup/placeNames';

import FlowerBox from './FlowerBox';
import { nearViewOf } from './OutdoorView';
import RenderedRoom from './RenderedRoom';

/** The window, whatever its room has in the drawn house. */
const WINDOW: Omit<WindowShape, 'interior'> = { x: 0, y: 0, ...ROOM_WINDOW, panes: 2, make: 'pane' };

/** What is seen behind a window: that of the place, behind the gate of the garage its shelves. */
const interiorOf = (opening: WindowShape | 'gate' | undefined): Interior =>
    opening === 'gate' ? 'laundry' : (opening?.interior ?? 'living');

/** Props of {@link RoomPicture}. */
export interface RoomPictureProps {
    readonly room: HouseRoom;
    readonly building: DeviceList['building'];
    /** What its devices say. */
    readonly state: RoomSituation;
    /** Its garden devices; only of a room at the place of the garden that has some. */
    readonly garden?: RoomGarden;
    /** Whether what its devices say is of now. */
    readonly current: boolean;
    /** Whether its devices have not all answered yet. */
    readonly loading: boolean;
}

/** Fills the drawing with the same scale as every other layer. */
const LAYER = {
    style: { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' },
} as const;
const WINDOW_LAYER = {
    viewBox: `${DRAWN_ROOM_VIEW.x} ${DRAWN_ROOM_VIEW.y} ${DRAWN_ROOM_VIEW.width} ${DRAWN_ROOM_VIEW.height}`,
    ...LAYER,
} as const;

/** Props of {@link Facade}. */
interface FacadeProps extends Pick<RoomPictureProps, 'state'> {
    readonly interior: Interior;
    /** The picture as it is read aloud, without what it is like outside. */
    readonly says: string;
}

/** The picture as it is read aloud, with the weather it shows. */
const useSaid = (says: string): string => [says, outsideText(useDrawnOutside())].filter(Boolean).join('. ');

/** The window in its wall, with what it says. */
const Facade = ({ interior, says, state: { light, window, smoke } }: FacadeProps): ReactElement => (
    <>
        <Wall
            color={IN_WOOD.has(interior) ? 'wood' : 'wall'}
            board={13}
            light={0.1}
            shadow={0.18}
            layer={WINDOW_LAYER}
        />
        <svg
            role="img"
            aria-label={useSaid(says)}
            data-house-window={interior}
            {...WINDOW_LAYER}
        >
            <RoomWindow
                shape={{ ...WINDOW, interior }}
                light={light}
                window={window}
                smoke={smoke}
            />
            <FlowerBox />
        </svg>
    </>
);

/** Props of {@link Outside}. */
interface OutsideProps extends Pick<RoomPictureProps, 'state' | 'garden'> {
    /** The id of the place. */
    readonly place: string;
    readonly area: OutdoorArea;
    /** The room as it is read aloud. */
    readonly says: string;
}

/** The place outside, with what it says. */
function Outside({ place, area, says, garden, state }: OutsideProps): ReactElement {
    const { Scene, layer, sky } = nearViewOf(area);
    const { hasLamp, light, window, smoke } = state;
    return (
        <>
            {sky ? null : (
                <Wall
                    color="wall"
                    board={13}
                    light={0.1}
                    shadow={0.18}
                    layer={{ ...LAYER, ...layer }}
                />
            )}
            <svg
                role="img"
                aria-label={useSaid(`${says}. ${placeName(place)}`)}
                data-house-outdoors={place}
                {...LAYER}
                {...layer}
            >
                <Scene {...{ hasLamp: !!hasLamp, light, window, smoke, water: garden?.seen, mower: garden?.mower }} />
            </svg>
        </>
    );
}

/**
 * The picture of a room.
 *
 * @param props - Component props, see {@link RoomPictureProps}.
 * @param props.room - The room.
 * @param props.building - The Bauform of its house.
 * @param props.state - What its devices say.
 * @param props.garden - Its garden devices.
 * @param props.current - Whether what its devices say is of now.
 * @param props.loading - Whether its devices have not all answered yet.
 * @returns The picture.
 */
export default function RoomPicture({
    room,
    building,
    state,
    garden,
    current,
    loading,
}: RoomPictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const lightOutside = useLightOutside(socket);
    const place = placeOf(room, building);
    const opening = place?.opening;
    const outdoors = !!opening && isOutdoors(opening);
    const says = roomText(room.name, state, lang, outdoors, garden);
    const outside = describeOutside(lightOutside);
    const scene = outdoors
        ? roomOutdoorsSceneOf({ place: opening.make, state: describePlace({ place, room, state, garden }), outside })
        : roomWindowSceneOf({ interior: interiorOf(opening), light: state.light, window: state.window, outside });
    return (
        <UnderTheSky
            light={lightOutside}
            sky={outdoors && nearViewOf(opening).sky}
        >
            <Box sx={{ position: 'absolute', inset: 0, filter: filterOf(current) }}>
                {outdoors ? (
                    <Outside {...{ place: place.id, area: opening, says, garden, state }} />
                ) : (
                    <Facade {...{ says, state, interior: interiorOf(opening) }} />
                )}
            </Box>
            <RenderedRoom
                // The picture of a room is never seen under the name of another, nor after it has moved.
                key={`${room.id} ${building} ${place?.id}`}
                // Before every device has answered a picture would be made in vain.
                scene={loading ? undefined : scene}
                smoke={state.smoke === 'smoke'}
                unsure={!!(state.unreadable || state.unconfirmed)}
                current={current}
            />
        </UnderTheSky>
    );
}
