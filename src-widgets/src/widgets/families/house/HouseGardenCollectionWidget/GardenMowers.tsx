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
import type { CSSProperties, ReactElement } from 'react';

import { MOWER_SIZE, type Spot } from '@/widgets/families/house/shared/drawing/gardenPlan';
import Mower, { MowerStation, type MowerLook } from '@/widgets/families/house/shared/drawing/Mower';
import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';
import { path } from '@/widgets/families/house/shared/drawing/pathText';
import type { GardenDeed } from '@/widgets/families/house/shared/gardenActions';
import type { MowerInScene } from '@/widgets/families/house/shared/rendering/gardenScene';
import useBegan from '@/widgets/families/house/shared/rendering/useBegan';
import { useStrayTaps } from '@/widgets/families/house/shared/useStrayTaps';

import type { MowerView } from './mowerView';
import type { PlateSpot } from './plateSpots';

/** How many mowers the picture has room for. */
const MOWERS_AT_ONCE = 3;

/** The part of the lawn a mower has: its station, the middle of its way, and how far it goes to each side. */
interface Lawn {
    readonly station: Spot;
    readonly middle: Spot;
    readonly reach: number;
}

/** The first one has its station before the shed, as the only one has. */
const FIRST: Spot = [300, -44];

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

/** How far to the left of its station a mower waits that idles. */
const BESIDE = 64;

/** The area of a mower that takes the tap. */
const AREA = { x: -36, y: -34, width: 78, height: 42 } as const;

/**
 * The plates: how far above a mower and above one in its station, the widest there is, and which share of one reaches to
 * the right of the first station, at the edge.
 */
const PLATE = { above: 64, aboveStation: 81, width: 240, toEdge: 0.25 } as const;

/** A mower in the picture. */
export interface DrawnMower {
    readonly mower: MowerView;
    readonly look: MowerLook;
    readonly station: Spot;
    /** Where it stands. */
    readonly at: Spot;
    /** How far it goes to each side while it mows. */
    readonly reach: number;
    /** Where its plate stands. */
    readonly plate: PlateSpot;
}

/** Where a mower stands on its part of the lawn. */
function placeOf(look: MowerLook, { station: [x, y], middle }: Lawn): Spot {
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

/** Where the plate of a mower stands. */
const plateOf = (look: MowerLook, at: Spot, station: Spot): PlateSpot => ({
    x: at[0],
    y: at[1] - (look === 'docked' ? PLATE.aboveStation : PLATE.above),
    width: PLATE.width,
    left: look === 'docked' && station[0] === FIRST[0] ? 1 - PLATE.toEdge : 0.5,
});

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
            const { station, reach } = lawn;
            const look = mower.state ?? 'unknown';
            const at = placeOf(look, lawn);
            return { mower, look, station, at, reach, plate: plateOf(look, at, station) };
        });
}

/**
 * The mowers as a gerechnetes Bild has them: what is said of one stands where it is seen there.
 *
 * @param mowers - The mowers, in the order of the list.
 * @param seen - Those of the picture.
 * @returns Those of the picture that are still there.
 */
export const mowersSeen = (mowers: readonly MowerView[], seen: readonly MowerInScene[]): readonly DrawnMower[] =>
    seen.flatMap(({ id, look, at, station, reach = 0 }) => {
        const mower = mowers.find(one => one.id === id);
        return mower ? [{ mower, look, station, at, reach, plate: plateOf(look, at, station) }] : [];
    });

/** How far from its station a mower has to be for the way between them to be seen. */
const WAY_AHEAD = 100;

/**
 * The way home of one that returns: behind it, and before it where there is room.
 *
 * @param props - Component props.
 * @param props.from - Where it is.
 * @param props.to - Its station.
 * @returns The way.
 */
export const WayHome = ({ from: [x, y], to }: { from: Spot; to: Spot }): ReactElement => (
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
    /** The deed, none where the tap does something else: what was meant for another one does nothing. */
    readonly does: GardenDeed | undefined;
}

/** Props of {@link GardenMowers}. */
export interface GardenMowersProps {
    readonly mowers: readonly DrawnMower[];
}

/**
 * The drawn mowers with their stations.
 *
 * @param props - Component props, see {@link GardenMowersProps}.
 * @param props.mowers - The mowers.
 * @returns The mowers.
 */
export default function GardenMowers({ mowers }: GardenMowersProps): ReactElement {
    return (
        <>
            {mowers.map(({ mower: { id }, station: [x, y] }) => (
                <g
                    key={id}
                    transform={`translate(${x} ${y}) scale(${MOWER_SIZE})`}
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
                            style={{ '--house-reach': `${reach}px` } as CSSProperties}
                        >
                            <g transform={`scale(${MOWER_SIZE})`}>
                                <g className={look === 'mowing' ? 'house-mower-turn' : undefined}>
                                    <Mower look={look} />
                                </g>
                            </g>
                        </g>
                    </g>
                </g>
            ))}
        </>
    );
}

/** Props of {@link MowerTaps}. */
export interface MowerTapsProps extends GardenMowersProps {
    /** What a tap on a mower does; none where there is nothing to do. */
    readonly tapOn: (mower: MowerView) => MowerTap | undefined;
    /** When each that mows began to, by the clock of the page. */
    readonly began: ReadonlyMap<string, number>;
}

/**
 * What is heard and tapped of a mower, wherever it drives. What the tap does changes as the mower reports, so one that was
 * meant to send it off never sends it back ({@link useStrayTaps}).
 */
function MowerTapArea({
    drawn: { mower, look, at, reach },
    tap,
    began,
}: {
    drawn: DrawnMower;
    tap: MowerTap | undefined;
    began: number | undefined;
}): ReactElement {
    const strayTaps = useStrayTaps(tap?.does);
    const mows = look === 'mowing';
    // It may only be driven here a moment after it began: with the picture that shows it so.
    const drivenSince = useBegan(mows);
    const animationDelay = mows && began !== undefined ? `${(began - drivenSince) / 1000}s` : undefined;
    return (
        <g transform={`translate(${at[0]} ${at[1]})`}>
            <g
                className={mows ? 'house-mower-drive' : undefined}
                style={{ '--house-reach': `${reach}px`, animationDelay } as CSSProperties}
            >
                <g {...strayTaps}>
                    <TapTarget
                        says={mower.says}
                        tap={tap}
                        area={AREA}
                        marks={{ 'data-garden-mower': look }}
                    />
                </g>
            </g>
        </g>
    );
}

/**
 * What is heard and tapped of the mowers.
 *
 * @param props - Component props, see {@link MowerTapsProps}.
 * @param props.mowers - The mowers.
 * @param props.tapOn - What a tap on one does.
 * @param props.began - When each began to mow.
 * @returns Their areas.
 */
export const MowerTaps = ({ mowers, tapOn, began }: MowerTapsProps): ReactElement => (
    <>
        {mowers.map(drawn => (
            <MowerTapArea
                key={drawn.mower.id}
                drawn={drawn}
                tap={tapOn(drawn.mower)}
                began={began.get(drawn.mower.id)}
            />
        ))}
    </>
);
