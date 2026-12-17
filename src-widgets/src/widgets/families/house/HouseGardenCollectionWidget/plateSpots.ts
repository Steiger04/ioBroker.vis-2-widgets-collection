/**
 * Where the plates of the widget „Garten“ stand in its picture, and how wide each may be beside the others.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/plateSpots
 * @remarks
 * In units of the drawing. What a plate says is cut to its width (`FittingText`), so plates that keep apart here do so
 * with every text. Pure.
 */

/** The place of a plate. */
export interface PlateSpot {
    /** Where it stands, with its upper edge. */
    readonly x: number;
    readonly y: number;
    /** The widest it may be. */
    readonly width: number;
    /** Which share of it lies left of {@link x}. */
    readonly left: number;
}

/** How high a plate is in the smallest pictures, where its text is no smaller than a text may be. */
const HEIGHT = 41;

/** What stays free between two plates. */
const GAP = 6;

/**
 * The plates with the widths at which none lies on another: where two at the same height would meet, both give way.
 *
 * @param spots - Their places.
 * @returns They, in the same order.
 */
export function keptApart(spots: readonly PlateSpot[]): readonly PlateSpot[] {
    const widths = spots.map(({ width }) => width);
    spots.forEach((one, index) =>
        spots.slice(index + 1).forEach((other, offset) => {
            if (Math.abs(one.y - other.y) >= HEIGHT) {
                return;
            }
            const [first, second] = one.x <= other.x ? [one, other] : [other, one];
            const shared = (second.x - first.x - GAP) / (1 - first.left + second.left);
            widths[index] = Math.min(widths[index], shared);
            widths[index + 1 + offset] = Math.min(widths[index + 1 + offset], shared);
        }),
    );
    return spots.map((spot, index) => ({ ...spot, width: widths[index] }));
}
