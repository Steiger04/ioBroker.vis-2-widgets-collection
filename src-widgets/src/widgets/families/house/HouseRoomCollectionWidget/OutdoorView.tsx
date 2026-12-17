/**
 * What the widget „Raum“ draws of a room outside the walls: the terrace, the balcony or the garden of the drawn house
 * from near.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/OutdoorView
 * @remarks
 * The places are those of the drawn house (`Terrace`, `Balcony`, `GardenPlace`), so a terrace looks in both as it is.
 * Here stands what is around them, to every edge of any box: the wall of the house and the land, or the window the
 * balcony lies before. That window belongs to another room and says nothing: it stays dark.
 */
import type { ReactElement, SVGProps } from 'react';

import Balcony from '@/widgets/families/house/shared/drawing/Balcony';
import { BalconyRailing } from '@/widgets/families/house/shared/drawing/Building';
import { ink } from '@/widgets/families/house/shared/drawing/dayPhase';
import { Garden } from '@/widgets/families/house/shared/drawing/Garden';
import GardenPlace from '@/widgets/families/house/shared/drawing/GardenPlace';
import type { OutdoorLook } from '@/widgets/families/house/shared/drawing/outdoorParts';
import type { OutdoorArea, Rect, WindowShape } from '@/widgets/families/house/shared/drawing/places';
import RoomWindow from '@/widgets/families/house/shared/drawing/RoomWindow';
import Terrace from '@/widgets/families/house/shared/drawing/Terrace';

import FlowerBox from './FlowerBox';

/** How a place outside is drawn from near. */
interface NearView {
    /** The part of the drawing that is always seen. */
    readonly view: Rect;
    /** Where that part stands in a box of another shape: the ground keeps to the lower edge, the wall to its side. */
    readonly keeps: 'xMinYMax' | 'xMidYMax' | 'xMidYMid';
    /** Whether the sky is to be seen. */
    readonly sky: boolean;
    readonly Scene: (look: OutdoorLook) => ReactElement;
}

/** The land behind a place: its far edge lies at `y`, `x` chooses the trees that stand there, `size` how near they are. */
const Land = ({ x, y, size }: { x: number; y: number; size: number }): ReactElement => (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
        <Garden
            form="house"
            terrace={false}
            garden
        />
    </g>
);

/** How far the wall reaches out of every picture. */
const FAR = 1200;

/** The boards of the wall beside the terrace, from its corner. */
const BOARDS = Array.from({ length: FAR / 16 }, (_, index) => `M${-12 - index * 16} ${-FAR}V-8`).join('');

/** The wall of the house, whose corner is at 0 and whose foot is at the floor of the terrace. */
const HouseWall = (): ReactElement => (
    <>
        <path
            d={`M${-FAR} ${-FAR}H0V-8H${-FAR}z`}
            fill={ink('wood')}
        />
        <path
            d={BOARDS}
            stroke="rgba(0, 0, 0, 0.16)"
            strokeWidth={1.6}
        />
        <path
            d={`M${-FAR}-22H0V-6H${-FAR}z`}
            fill={ink('base')}
        />
    </>
);

/** The window behind the balcony, as the drawn flat has it. */
const BEHIND_BALCONY: WindowShape = {
    x: 136,
    y: -190,
    width: 92,
    height: 58,
    panes: 3,
    make: 'pane',
    interior: 'living',
};

/** The places by how they are made. */
const NEAR: Readonly<Record<OutdoorArea['make'], NearView>> = {
    pergola: {
        view: { x: -32, y: -190, width: 262, height: 222 },
        keeps: 'xMinYMax',
        sky: true,
        Scene: look => (
            <>
                <Land
                    x={-188}
                    y={-50}
                    size={0.6}
                />
                <HouseWall />
                <Terrace
                    width={196}
                    height={134}
                    {...look}
                />
            </>
        ),
    },
    bed: {
        view: { x: 2, y: -134, width: 236, height: 160 },
        keeps: 'xMidYMax',
        sky: true,
        Scene: look => (
            <>
                <Land
                    x={-52}
                    y={-58}
                    size={0.4}
                />
                <GardenPlace
                    width={230}
                    {...look}
                />
            </>
        ),
    },
    balcony: {
        // Where it is at the drawn flat.
        view: { x: 92, y: -224, width: 186, height: 126 },
        keeps: 'xMidYMid',
        sky: false,
        Scene: look => (
            <>
                <g transform="translate(136 -190)">
                    <RoomWindow shape={BEHIND_BALCONY} />
                </g>
                <g transform="translate(126 -132)">
                    <Balcony
                        width={118}
                        height={24}
                        {...look}
                    />
                </g>
                <BalconyRailing />
                <g transform="translate(139 -204)">
                    <FlowerBox />
                </g>
            </>
        ),
    },
};

/**
 * How a place outside is seen from near.
 *
 * @param area - The place.
 * @param area.make - How it is made.
 * @returns Its scene, whether there is a sky above it, and the `svg` it is drawn in.
 */
export function nearViewOf({ make }: OutdoorArea): Pick<NearView, 'sky' | 'Scene'> & {
    readonly layer: Pick<SVGProps<SVGSVGElement>, 'viewBox' | 'preserveAspectRatio'>;
} {
    const { view, keeps, sky, Scene } = NEAR[make];
    return {
        sky,
        Scene,
        layer: {
            viewBox: `${view.x} ${view.y} ${view.width} ${view.height}`,
            preserveAspectRatio: `${keeps} meet`,
        },
    };
}
