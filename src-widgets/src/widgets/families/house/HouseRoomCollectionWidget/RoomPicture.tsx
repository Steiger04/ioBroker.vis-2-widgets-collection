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
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { DeviceList, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import Outdoors from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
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
import type { RoomGarden } from '@/widgets/families/house/shared/roomGarden';
import type { RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';
import { placeName } from '@/widgets/families/house/shared/setup/placeNames';

import FlowerBox from './FlowerBox';
import { nearViewOf } from './OutdoorView';

/** The window, whatever its room has in the drawn house. */
const WINDOW: Omit<WindowShape, 'interior'> = { x: 0, y: 0, width: 92, height: 64, panes: 2, make: 'pane' };

/** The part of the drawing that is always seen, around the window. */
const VIEW = { x: -46, y: -24, width: 184, height: 112 } as const;

/** The interiors behind a wall of wood, as in the gable of the drawn house. */
const IN_WOOD: ReadonlySet<Interior> = new Set<Interior>(['study', 'children', 'bath']);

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
    /** Whether it has a lamp: without one no light is drawn outside. */
    readonly hasLamp: boolean;
    /** Whether what its devices say is of now. */
    readonly current: boolean;
}

/** Fills the drawing with the same scale as every other layer. */
const LAYER = {
    style: { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' },
} as const;
const WINDOW_LAYER = { viewBox: `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`, ...LAYER } as const;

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
interface OutsideProps extends Pick<RoomPictureProps, 'state' | 'garden' | 'hasLamp'> {
    /** The id of the place. */
    readonly place: string;
    readonly area: OutdoorArea;
    /** The room as it is read aloud. */
    readonly says: string;
}

/** The place outside, with what it says. */
function Outside({ place, area, says, hasLamp, garden, state: { light, window, smoke } }: OutsideProps): ReactElement {
    const { Scene, layer, sky } = nearViewOf(area);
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
                <Scene {...{ hasLamp, light, window, smoke, water: garden?.seen, mower: garden?.mower }} />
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
 * @param props.hasLamp - Whether it has a lamp.
 * @param props.current - Whether what its devices say is of now.
 * @returns The picture.
 */
export default function RoomPicture({
    room,
    building,
    state,
    garden,
    hasLamp,
    current,
}: RoomPictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const place = placeOf(room, building);
    const opening = place?.opening;
    const outdoors = !!opening && isOutdoors(opening);
    const says = roomText(room.name, state, lang, outdoors, garden);
    const picture = outdoors ? (
        <Outside {...{ place: place.id, area: opening, says, hasLamp, garden, state }} />
    ) : (
        <Facade {...{ says, state, interior: interiorOf(opening) }} />
    );
    return (
        <Outdoors
            connection={socket}
            sky={outdoors && nearViewOf(opening).sky}
        >
            <Box sx={{ position: 'absolute', inset: 0, filter: current ? 'none' : 'grayscale(0.9)' }}>{picture}</Box>
        </Outdoors>
    );
}
