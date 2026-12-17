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

/**
 * Where they stand, and the widest a plate may be there by how many there are: the first one at the shed, as the only
 * one does, the next one at the tree, the third on the other side of the shed.
 */
const PLACES = [
    { x: 233, widths: [220, 160, 122] },
    { x: 72, widths: [0, 160, 160] },
    { x: 358, widths: [0, 0, 122] },
] as const;

/** How many Regentonnen the picture has room for. */
const BARRELS_AT_ONCE = PLACES.length;

/** How far down they stand, and how far above that their plates are. */
const GROUND = -62;
const PLATE_ABOVE = 96;

/** A Regentonne in the picture. */
export interface DrawnBarrel {
    readonly barrel: BarrelView;
    /** Where it stands. */
    readonly x: number;
    /** Where its plate stands, and the widest it may be. */
    readonly plate: { readonly x: number; readonly y: number; readonly width: number };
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
        const { x, widths } = PLACES[index];
        return { barrel, x, plate: { x, y: GROUND - PLATE_ABOVE, width: widths[shown.length - 1] } };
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
