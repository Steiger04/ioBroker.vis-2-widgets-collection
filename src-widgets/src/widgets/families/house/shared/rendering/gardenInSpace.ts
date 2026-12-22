/**
 * How the things of the widget „Garten“ stand in space, so that they are seen where the drawing has them.
 *
 * @module widgets/families/house/shared/rendering/gardenInSpace
 * @remarks
 * The other way round than for the house: the plan of the garden (`gardenPlan`) says where a thing is seen, and from that
 * follow the depth it stands in and how large it is there. So the plates, the taps and the ways of the mowers are the same
 * over both pictures, and nothing has to change its place when one gives way to the other. The workshop builds by it, and
 * what moves over the picture is placed by it. Pure.
 */
import { GARDEN_BED, MOWER_SIZE, type Spot } from '../drawing/gardenPlan';
import { drivingRect, type DrivingWay, type Spray } from './outdoorsInSpace';
import { seenAt, type Eye } from './pictureSpace';

/** Where the eye is: high enough to look onto the soil of the beds, and to the right, so the side of the house is seen. */
export const GARDEN_EYE: Eye = { x: 40, up: 300, away: 1100 };

/** Where a thing stands. */
export interface Stand {
    /** Its foot, on the ground. */
    readonly at: readonly [x: number, y: number, z: number];
    /** How large it is there to be seen as large as it is drawn. */
    readonly size: number;
}

/**
 * Where a thing stands whose foot is seen at a point of the ground.
 *
 * @param spot - The point.
 * @param spot.0 - How far to the right.
 * @param spot.1 - How far down.
 * @param floor - How high the ground is there.
 * @returns Its foot, and its size.
 */
export function standAt([x, y]: Spot, floor = 0): Stand {
    const { x: middle, up, away } = GARDEN_EYE;
    const nearer = (up + y) / (up - floor);
    return { at: [middle + (x - middle) / nearer, floor, away * (1 - 1 / nearer)], size: 1 / nearer };
}

/** The bed as the workshop builds it, around the middle of its foot: its size in units of its own. */
export const BED_BOX = { width: 126, deep: 54, high: 20.5 } as const;

/** The sprinkler in such a bed: how far before its middle it stands and the height of its head. */
export const BED_SPRINKLER = { before: BED_BOX.deep / 2 - 10, head: 38 } as const;

/** How far the water of a bed goes to a side and how high it rises, seen in shares of its width. */
const SPRAY = { reach: 0.56, high: 0.3 } as const;

/**
 * Where a bed stands: its front is seen where the drawing has its box.
 *
 * @param x - Where it begins.
 * @returns The middle of its foot, and how many times as large it is as {@link BED_BOX}.
 */
export function bedStand(x: number): Stand {
    const { width, height, y } = GARDEN_BED;
    const front = standAt([x + width / 2, y + height + 3]);
    const size = (front.size * width) / BED_BOX.width;
    const [middle, , z] = front.at;
    return { at: [middle, 0, z - (BED_BOX.deep / 2) * size], size };
}

/**
 * The water of a bed.
 *
 * @param x - Where the bed begins.
 * @returns Where its sprinkler stands, and how far its water goes.
 */
export function bedSpray(x: number): Spray {
    const { at, size } = bedStand(x);
    const wide = BED_BOX.width * size;
    return {
        at: [at[0], at[2] + BED_SPRINKLER.before * size],
        head: BED_SPRINKLER.head * size,
        // Down to the edge of the bed, not to the ground.
        ground: (BED_BOX.high - 4) * size,
        reach: wide * SPRAY.reach,
        high: wide * SPRAY.high,
    };
}

/**
 * Where a mower stands, or its station.
 *
 * @param spot - Where it is seen.
 * @returns Its foot and its size.
 */
export function mowerStand(spot: Spot): Stand {
    const { at, size } = standAt(spot);
    return { at, size: size * MOWER_SIZE };
}

/**
 * Where a mower is seen that mows.
 *
 * @param middle - The middle of its way.
 * @param reach - How far it goes to each side.
 * @returns It.
 */
export function mowerWay(middle: Spot, reach: number): DrivingWay {
    const {
        at: [x, , z],
        size,
    } = mowerStand(middle);
    return { at: seenAt(GARDEN_EYE, drivingRect(x, size), z), reach };
}
