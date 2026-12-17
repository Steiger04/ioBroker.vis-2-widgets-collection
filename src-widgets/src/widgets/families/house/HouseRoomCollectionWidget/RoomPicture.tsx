/**
 * The drawn window of one room in its wall: its light, how open it is, smoke behind it, and what it is like outside.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/RoomPicture
 * @remarks
 * Fills the positioned element around it: the window as large as it fits, the wall to every edge. The window is the one
 * of the family (`RoomWindow`), what is seen behind it follows the place of the room in the drawn house; a room without
 * one has the window of a living room. Read aloud it is one picture, in the words of the drawn house (`roomTexts`).
 * Nothing in it is tapped: the light has its switch beside it.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { DeviceList, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { ink } from '@/widgets/families/house/shared/drawing/dayPhase';
import Outdoors from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { BUILDING_PLANS, type Interior, type WindowShape } from '@/widgets/families/house/shared/drawing/places';
import RoomWindow from '@/widgets/families/house/shared/drawing/RoomWindow';
import { outsideText } from '@/widgets/families/house/shared/outsideTexts';
import type { RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';

import FlowerBox from './FlowerBox';

/** The window, whatever its room has in the drawn house. */
const WINDOW: Omit<WindowShape, 'interior'> = { x: 0, y: 0, width: 92, height: 64, panes: 2, make: 'pane' };

/** The part of the drawing that is always seen, around the window. */
const VIEW = { x: -46, y: -24, width: 184, height: 112 } as const;

/** How far the wall reaches beyond it: to the edges of every box. */
const WALL = { x: -900, y: -900, width: 1900, height: 1900 } as const;

/** The joints between the boards of the wall. */
const JOINTS = Array.from({ length: 70 }, (_, index) => `M-900 ${index * 13 - 400}H1000`).join('');

/** The interiors behind a wall of wood, as in the gable of the drawn house. */
const IN_WOOD: ReadonlySet<Interior> = new Set<Interior>(['study', 'children', 'bath']);

/** What is seen behind the window of a room: that of its place, behind the gate of the garage its shelves. */
function interiorOf(room: HouseRoom, building: DeviceList['building']): Interior {
    const place = BUILDING_PLANS[building].places.find(({ id }) => id === room.places[building]);
    if (!place) {
        return 'living';
    }
    return place.opening === 'gate' ? 'laundry' : place.opening.interior;
}

/** Props of {@link RoomPicture}. */
export interface RoomPictureProps {
    readonly room: HouseRoom;
    readonly building: DeviceList['building'];
    /** What its devices say. */
    readonly state: RoomSituation;
    /** Whether that is of now. */
    readonly current: boolean;
}

/** Fills the drawing with the same scale as every other layer. */
const LAYER = {
    viewBox: `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`,
    style: { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' },
} as const;

/** The wall in the light that falls on it from above. */
const Wall = ({ interior }: { interior: Interior }): ReactElement => (
    <>
        <svg
            aria-hidden
            {...LAYER}
        >
            <rect
                {...WALL}
                fill={ink(IN_WOOD.has(interior) ? 'wood' : 'wall')}
            />
            <path
                d={JOINTS}
                stroke="rgba(0, 0, 0, 0.15)"
                strokeWidth={1.6}
            />
        </svg>
        <Box
            sx={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to bottom left, rgba(255, 255, 255, 0.1), rgba(0, 0, 0, 0.18))',
            }}
        />
    </>
);

/** The window in its wall, with what it says. */
function Facade({ room, building, state }: Omit<RoomPictureProps, 'current'>): ReactElement {
    const interior = interiorOf(room, building);
    const { light, window, smoke } = state;
    const outside = outsideText(useDrawnOutside());
    return (
        <>
            <Wall interior={interior} />
            <svg
                role="img"
                aria-label={[roomText(room.name, state), outside].filter(Boolean).join('. ')}
                data-house-window={interior}
                {...LAYER}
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
}

/**
 * The window of a room.
 *
 * @param props - Component props, see {@link RoomPictureProps}.
 * @param props.current - Whether what its devices say is of now.
 * @returns The picture.
 */
export default function RoomPicture({ current, ...room }: RoomPictureProps): ReactElement {
    const { socket } = useContext(CollectionContext);
    return (
        <Outdoors
            connection={socket}
            sky={false}
        >
            <Box sx={{ position: 'absolute', inset: 0, filter: current ? 'none' : 'grayscale(0.9)' }}>
                <Facade {...room} />
            </Box>
        </Outdoors>
    );
}
