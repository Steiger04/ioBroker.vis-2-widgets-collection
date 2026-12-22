/**
 * The Regentonnen of the widget „Garten“: where each stands behind the beds, and where its plate is.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/GardenBarrels
 * @remarks
 * There is room for {@link BARRELS_AT_ONCE}, in the order of the list; the counter speaks of all.
 */
import type { ReactElement } from 'react';

import type { Spot } from '@/widgets/families/house/shared/drawing/gardenPlan';
import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';

import Barrel, { BARREL } from './Barrel';
import type { BarrelView } from './barrelView';
import type { PlateSpot } from './plateSpots';

/** A place for one: how far above the ground its plate is, and which share of the plate lies left of it. */
interface Place {
    readonly x: number;
    readonly above: number;
    readonly left: number;
}

/**
 * The places: at the shed, as the only one has it, then at the tree, then on the other side of the shed. The plates are
 * clear of those of the mowers in their stations.
 */
const PLACES: readonly Place[] = [
    { x: 233, above: 106, left: 0.5 },
    { x: 72, above: 115, left: 0.5 },
    // Near the edge of a narrow picture.
    { x: 358, above: 106, left: 0.8 },
];

/** How much of the first plate lies left of its place where the third one needs the room at its right. */
const BESIDE_THIRD = 0.65;

/** How many Regentonnen the picture has room for. */
const BARRELS_AT_ONCE = PLACES.length;

/** How far down they stand. */
const GROUND = -62;

/** The widest a plate may be. */
const PLATE_WIDTH = 220;

/** A Regentonne in the picture. */
export interface DrawnBarrel {
    readonly barrel: BarrelView;
    /** Where it stands. */
    readonly at: Spot;
    /** Where its plate stands. */
    readonly plate: PlateSpot;
}

/**
 * The Regentonnen the picture shows, each with its place.
 *
 * @param barrels - The Regentonnen, in the order of the list.
 * @returns Those there is room for, in the same order.
 */
export function drawnBarrels(barrels: readonly BarrelView[]): readonly DrawnBarrel[] {
    const shown = barrels.slice(0, BARRELS_AT_ONCE);
    return shown.map((barrel, index) => {
        const { x, above, left } = PLACES[index];
        const besideThird = index === 0 && shown.length === BARRELS_AT_ONCE;
        return {
            barrel,
            at: [x, GROUND],
            plate: { x, y: GROUND - above, width: PLATE_WIDTH, left: besideThird ? BESIDE_THIRD : left },
        };
    });
}

/** Props of {@link GardenBarrels}. */
export interface GardenBarrelsProps {
    readonly barrels: readonly DrawnBarrel[];
}

/**
 * The drawn Regentonnen.
 *
 * @param props - Component props, see {@link GardenBarrelsProps}.
 * @param props.barrels - The Regentonnen.
 * @returns The Regentonnen.
 */
const GardenBarrels = ({ barrels }: GardenBarrelsProps): ReactElement => (
    <>
        {barrels.map(({ barrel: { id, level }, at: [x, y] }) => (
            <g
                key={id}
                transform={`translate(${x} ${y})`}
            >
                <Barrel level={level} />
            </g>
        ))}
    </>
);

/** Props of {@link BarrelTaps}. */
export interface BarrelTapsProps extends GardenBarrelsProps {
    /** What a tap on a Regentonne does; none where there is nothing to do. */
    readonly tapOn: (barrel: BarrelView) => Tap | undefined;
}

/**
 * What is heard and tapped of the Regentonnen.
 *
 * @param props - Component props, see {@link BarrelTapsProps}.
 * @param props.barrels - The Regentonnen.
 * @param props.tapOn - What a tap on one does.
 * @returns Their areas.
 */
export const BarrelTaps = ({ barrels, tapOn }: BarrelTapsProps): ReactElement => (
    <>
        {barrels.map(({ barrel, at: [x, y] }) => (
            <g
                key={barrel.id}
                transform={`translate(${x} ${y})`}
            >
                <TapTarget
                    says={barrel.says}
                    tap={tapOn(barrel)}
                    area={{
                        x: -BARREL.width / 2 - 4,
                        y: -BARREL.height - 8,
                        width: BARREL.width + 8,
                        height: BARREL.height + 12,
                    }}
                    marks={{ 'data-garden-barrel': '', 'data-garden-level': String(barrel.level ?? 'unknown') }}
                />
            </g>
        ))}
    </>
);

export default GardenBarrels;
