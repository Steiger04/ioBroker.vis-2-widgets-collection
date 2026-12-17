/**
 * The mowers of the widget „Garten“: where each stands on the lawn behind the beds, and where its plate is.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/GardenMowers
 * @remarks
 * The way to and fro is drawn, not measured: no data point says where a mower is. Only one that says it is in its station
 * stands there. One that idles waits beside it, one nobody knows anything of stands pale on the lawn.
 *
 * There is room for {@link MOWERS_AT_ONCE}; of more the ones that are stuck are drawn first, and the counter speaks of
 * all. A mower keeps its part of the lawn whatever it does.
 */
import type { ReactElement } from 'react';

import Mower, { MowerStation, type MowerLook } from '@/widgets/families/house/shared/drawing/Mower';
import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';
import { path } from '@/widgets/families/house/shared/drawing/pathText';
import { useStrayTaps } from '@/widgets/families/house/shared/useStrayTaps';

import type { MowerView } from './mowerView';

/** How many mowers the picture has room for. */
const MOWERS_AT_ONCE = 3;

type Point = readonly [x: number, y: number];

/** The part of the lawn a mower has: its station, the middle of its way, and how far it goes to each side. */
interface Lawn {
    readonly station: Point;
    readonly middle: Point;
    readonly reach: number;
}

/** The first one has its station before the shed, as the only one has. */
const FIRST: Point = [300, -44];

/** The parts of the lawn by how many mowers there are. */
const LAWNS: readonly (readonly Lawn[])[] = [
    [],
    [{ station: FIRST, middle: [3, -26], reach: 95 }],
    [
        { station: FIRST, middle: [130, -26], reach: 45 },
        { station: [-72, -50], middle: [-48, -26], reach: 40 },
    ],
    [
        { station: FIRST, middle: [236, -26], reach: 20 },
        { station: [-72, -50], middle: [-62, -26], reach: 25 },
        { station: [112, -54], middle: [92, -26], reach: 25 },
    ],
];

/** How large mower and station are drawn. */
const SIZE = 1.15;

/** How far to the left of its station a mower waits that idles. */
const BESIDE = 64;

/** The area of a mower that takes the tap. */
const AREA = { x: -36, y: -34, width: 78, height: 42 } as const;

/** The plates: how far above a mower, and which share of one reaches to the right of the first station, at the edge. */
const PLATE = { above: 64, aboveStation: 78, toEdge: 0.25 } as const;

/** The widest a plate may be, by how many mowers there are. */
const PLATE_WIDTHS = [0, 240, 220, 160] as const;

/** A mower in the picture. */
export interface DrawnMower {
    readonly mower: MowerView;
    readonly look: MowerLook;
    readonly station: Point;
    /** Where it stands. */
    readonly at: Point;
    /** How far it goes to each side while it mows. */
    readonly reach: number;
    /** Where its plate stands, the widest it may be, and which share of it lies left of that place. */
    readonly plate: { readonly x: number; readonly y: number; readonly width: number; readonly left: number };
}

/** Where a mower stands on its part of the lawn. */
function placeOf(look: MowerLook, { station: [x, y], middle }: Lawn): Point {
    switch (look) {
        case 'docked':
            return [x, y];
        case 'ready':
            return [x - BESIDE, middle[1]];
        case 'returning':
            return [(x + middle[0]) / 2, (y + middle[1]) / 2];
        default:
            return middle;
    }
}

/**
 * The mowers the picture shows, each with its place.
 *
 * @param mowers - The mowers, in the order of the list.
 * @returns Those there is room for, in the same order.
 */
export function drawnMowers(mowers: readonly MowerView[]): readonly DrawnMower[] {
    const shown = [...mowers]
        .sort((one, other) => Number(other.state === 'stuck') - Number(one.state === 'stuck'))
        .slice(0, MOWERS_AT_ONCE);
    return mowers
        .filter(mower => shown.includes(mower))
        .map((mower, index): DrawnMower => {
            const lawn = LAWNS[shown.length][index];
            const look = mower.state ?? 'unknown';
            const at = placeOf(look, lawn);
            const atEdge = look === 'docked' && index === 0;
            return {
                mower,
                look,
                station: lawn.station,
                at,
                reach: lawn.reach,
                plate: {
                    x: at[0],
                    y: at[1] - (look === 'docked' ? PLATE.aboveStation : PLATE.above),
                    width: PLATE_WIDTHS[shown.length],
                    left: atEdge ? 1 - PLATE.toEdge : 0.5,
                },
            };
        });
}

/** How far from its station a mower has to be for the way between them to be seen. */
const WAY_AHEAD = 100;

/** The way home of one that returns: behind it, and before it where there is room. */
const WayHome = ({ from: [x, y], to }: { from: Point; to: Point }): ReactElement => (
    <path
        className="house-mower-way"
        d={
            path`M${x - 88} ${y - 3}h48` +
            (to[0] - x > WAY_AHEAD ? path`M${x + 40} ${y - 3}L${to[0] - 44} ${to[1] - 1}` : '')
        }
        stroke="#f4f8e8"
        strokeWidth={3}
        strokeDasharray="7 9"
        strokeLinecap="round"
        opacity={0.8}
    />
);

/** What a tap on a mower does. */
export interface MowerTap extends Tap {
    /** The deed: what was meant for another one does nothing. */
    readonly does: string;
}

/**
 * A mower with its tap. What the tap does changes as the mower reports, so one that was meant to send it off never sends
 * it back ({@link useStrayTaps}).
 */
function TappedMower({ mower, look, tap }: Pick<DrawnMower, 'mower' | 'look'> & { tap?: MowerTap }): ReactElement {
    const strayTaps = useStrayTaps(tap?.does ?? '');
    return (
        <g {...strayTaps}>
            <TapTarget
                says={mower.says}
                tap={tap}
                area={AREA}
                marks={{ 'data-garden-mower': look }}
            >
                <g transform={`scale(${SIZE})`}>
                    <g className={look === 'mowing' ? 'house-mower-turn' : undefined}>
                        <Mower look={look} />
                    </g>
                </g>
            </TapTarget>
        </g>
    );
}

/** Props of {@link GardenMowers}. */
export interface GardenMowersProps {
    readonly mowers: readonly DrawnMower[];
    /** What a tap on a mower does; none where there is nothing to do. */
    readonly tapOn: (mower: MowerView) => MowerTap | undefined;
}

/**
 * The mowers with their stations.
 *
 * @param props - Component props, see {@link GardenMowersProps}.
 * @param props.mowers - The mowers.
 * @param props.tapOn - What a tap on one does.
 * @returns The mowers.
 */
export default function GardenMowers({ mowers, tapOn }: GardenMowersProps): ReactElement {
    return (
        <>
            {mowers.map(({ mower: { id }, station: [x, y] }) => (
                <g
                    key={id}
                    transform={`translate(${x} ${y}) scale(${SIZE})`}
                >
                    <MowerStation />
                </g>
            ))}
            {mowers.map(({ mower, look, station, at, reach }) => (
                <g key={mower.id}>
                    {look === 'returning' ? (
                        <WayHome
                            from={at}
                            to={station}
                        />
                    ) : null}
                    <g transform={`translate(${at[0]} ${at[1]})`}>
                        <g
                            className={look === 'mowing' ? 'house-mower-drive' : undefined}
                            style={{ '--house-reach': `${reach}px` } as React.CSSProperties}
                        >
                            <TappedMower
                                mower={mower}
                                look={look}
                                tap={tapOn(mower)}
                            />
                        </g>
                    </g>
                </g>
            ))}
        </>
    );
}
