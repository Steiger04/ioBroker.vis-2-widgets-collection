/**
 * The Regentonnen of the widget „Garten“: where each stands behind the beds, and where its plate is.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/GardenBarrels
 * @remarks
 * There is room for {@link BARRELS_AT_ONCE}, in the order of the list; the counter speaks of all.
 */
import type { ReactElement } from 'react';

import TapTarget, { type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';

import Barrel, { BARREL } from './Barrel';
import type { BarrelView } from './barrelView';

/** Where they stand: the first one at the shed, as the only one does, the next one behind it, the third at the house. */
const PLACES = [
    { x: 233, left: 0.5 },
    { x: 384, left: 0.75 },
    { x: 108, left: 0.5 },
] as const;

/** How many Regentonnen the picture has room for. */
const BARRELS_AT_ONCE = PLACES.length;

/** How far down they stand, and how far above that their plates are. */
const GROUND = -62;
const PLATE_ABOVE = 96;

/** The widest a plate may be, by how many Regentonnen there are. */
const PLATE_WIDTHS = [0, 220, 148, 124] as const;

/** A Regentonne in the picture. */
export interface DrawnBarrel {
    readonly barrel: BarrelView;
    /** Where it stands. */
    readonly x: number;
    /** Where its plate stands, the widest it may be, and which share of it lies left of that place. */
    readonly plate: { readonly x: number; readonly y: number; readonly width: number; readonly left: number };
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
        const { x, left } = PLACES[index];
        return { barrel, x, plate: { x, y: GROUND - PLATE_ABOVE, width: PLATE_WIDTHS[shown.length], left } };
    });
}

/** Props of {@link GardenBarrels}. */
export interface GardenBarrelsProps {
    readonly barrels: readonly DrawnBarrel[];
    /** What a tap on a Regentonne does; none where there is nothing to do. */
    readonly tapOn: (barrel: BarrelView) => Tap | undefined;
}

/**
 * The Regentonnen.
 *
 * @param props - Component props, see {@link GardenBarrelsProps}.
 * @param props.barrels - The Regentonnen.
 * @param props.tapOn - What a tap on one does.
 * @returns The Regentonnen.
 */
export default function GardenBarrels({ barrels, tapOn }: GardenBarrelsProps): ReactElement {
    return (
        <>
            {barrels.map(({ barrel, x }) => (
                <g
                    key={barrel.id}
                    transform={`translate(${x} ${GROUND})`}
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
                    >
                        <Barrel level={barrel.level} />
                    </TapTarget>
                </g>
            ))}
        </>
    );
}
