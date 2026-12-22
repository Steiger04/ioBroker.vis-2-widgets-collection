/**
 * Where the gerechnetes Bild of the house shows its places: the plan of the drawing, with the depth each thing stands in.
 *
 * @module widgets/families/house/shared/rendering/houseInSpace
 * @remarks
 * The one source for it: the scene is built from the same plan and the same depths, and the names and the taps over the
 * picture follow from them. The front wall is the plane of the picture, so its windows are where the drawing has them.
 * Pure.
 */
import type { Building } from '../deviceList';
import { drawnHouse, layoutOf, type PictureLayout } from '../drawing/pictureLayout';
import type { LabelSlot, Rect } from '../drawing/places';
import { seenAt, type Eye } from './pictureSpace';

/** Where the eye is before the house: to the right and above, so the roof, the side of the house and the ground are seen. */
export const HOUSE_EYE: Eye = { x: 430, up: 260, away: 1500 };

/** How far the front of the garage stands back from the wall of the house. */
export const GARAGE_DEPTH = -34;

/** How far the railing of the balcony stands before the wall. */
export const BALCONY_DEPTH = 44;

/** The depth of the places that are not in the front wall. */
const DEPTHS: Readonly<Record<string, number>> = { garage: GARAGE_DEPTH, balcony: BALCONY_DEPTH };

/** A name goes to the side with what it names; how high it stands keeps it apart from the others. */
const movedWith = (label: LabelSlot, from: Rect, to: Rect): LabelSlot => ({
    ...label,
    x: label.x + to.x + to.width / 2 - from.x - from.width / 2,
});

/** The layouts that were asked for, by that of the drawing, which is the same object for the same house. */
const known = new WeakMap<PictureLayout, PictureLayout>();

/**
 * Where the picture of the house shows its places, and where the taps belong.
 *
 * @param building - The Bauform.
 * @param isThere - Whether the place outside with this id is in the picture.
 * @param small - Whether it stands small under a large sky.
 * @returns The layout; the same object for the same house.
 */
export function renderedHouseLayout(
    building: Building,
    isThere: (place: string) => boolean,
    small = false,
): PictureLayout {
    const { layout: drawn } = drawnHouse(building, small, isThere);
    let layout = known.get(drawn);
    if (!layout) {
        const places = [...drawn.places.values()].map(({ id, at, gate, label, alone, outdoors }) => {
            const depth = DEPTHS[id] ?? 0;
            const seen = seenAt(HOUSE_EYE, at, depth);
            return {
                id,
                at: seen,
                ...(gate ? { gate: seenAt(HOUSE_EYE, gate, depth) } : {}),
                label: movedWith(label, at, seen),
                ...(alone ? { alone } : {}),
                ...(outdoors ? { outdoors } : {}),
            };
        });
        layout = layoutOf({ ...drawn, places });
        known.set(drawn, layout);
    }
    return layout;
}
