/**
 * The Bildaufteilung: where a picture shows its places, and where the names and the taps over it belong for that.
 *
 * @module widgets/families/house/shared/drawing/pictureLayout
 * @remarks
 * What lies over a picture of the house knows no measure of its own: each kind of picture says where it shows the
 * places ({@link ShownPlaces}), in units of its own, and {@link layoutOf} makes of it where a tap belongs. For the drawn
 * picture that is {@link drawnHouse}. Pure.
 */
import type { Building } from '../deviceList';
import {
    BUILDING_PLANS,
    doorAreaOf,
    drawnPlan,
    gateIn,
    isOutdoors,
    type BuildingPlan,
    type LabelSlot,
    type Rect,
} from './places';

/** Where a picture shows one place. */
export interface ShownPlace {
    readonly id: string;
    /** Its opening, or the ground it takes outside. */
    readonly at: Rect;
    /** The gate in it, for the garage: what its lamp and smoke light up is that, not the wall around it. */
    readonly gate?: Rect;
    /** Where the name of its room stands. */
    readonly label: LabelSlot;
    /**
     * For a place that is gone where the picture shows the house alone: where its name stands there, when it has to be
     * read all the same.
     */
    readonly alone?: LabelSlot;
    /** Only where it lies outside the walls. */
    readonly outdoors?: true;
}

/** Where a picture shows what it shows, in units of its own. */
export interface ShownPlaces {
    /** The part that is always seen. */
    readonly view: Rect;
    /** The part a box shows that is too small for what lies beside the house; none where nothing does. */
    readonly house?: Rect;
    readonly door: Rect;
    /** The name of the front door. */
    readonly doorLabel: LabelSlot;
    readonly places: readonly ShownPlace[];
}

/** A place with the area that takes its tap. */
export interface LaidOutPlace extends ShownPlace {
    readonly tap: Rect;
}

/** Where a picture shows its places, and where the taps on them belong. */
export interface PictureLayout extends Omit<ShownPlaces, 'places'> {
    /** The places by their id. The front door takes a tap where it is seen. */
    readonly places: ReadonlyMap<string, LaidOutPlace>;
}

/** The least unit (px) at which the names of all rooms stand: below, a name is little more than its first letter. */
export const LEAST_UNIT_WITH_NAMES = 0.42;

/** How far around it an opening takes a tap at the least, and the edge its area grows to where there is room. */
const TAP = { margin: 6, edge: 110 } as const;

/** A side of a rectangle: from where to where it reaches. */
type Span = readonly [from: number, to: number];

const spansOf = ({ x, y, width, height }: Rect): readonly [Span, Span] => [
    [x, x + width],
    [y, y + height],
];

const widened = ([from, to]: Span, by: number): Span => [from - by, to + by];

/** The room between two spans; negative where they overlap. */
const between = (a: Span, b: Span): number => Math.max(a[0], b[0]) - Math.min(a[1], b[1]);

/** A span that ends halfway to another. */
const halfwayTo = ([from, to]: Span, own: Span, other: Span): Span =>
    other[0] >= own[1] ? [from, Math.min(to, (own[1] + other[0]) / 2)] : [Math.max(from, (own[0] + other[1]) / 2), to];

/** An opening and what is around it, but never more than halfway to another. */
function tapAreaAmong(at: Rect, others: readonly Rect[]): Rect {
    const own = spansOf(at);
    const grown = own.map(span => widened(span, Math.max(TAP.margin, (TAP.edge - (span[1] - span[0])) / 2)));
    for (const other of others.map(spansOf)) {
        // Two openings part where more lies between them, the same for both.
        const axis = between(own[0], other[0]) >= between(own[1], other[1]) ? 0 : 1;
        grown[axis] = halfwayTo(grown[axis], own[axis], other[axis]);
    }
    const [[x, right], [y, bottom]] = grown;
    return { x, y, width: right - x, height: bottom - y };
}

/**
 * Where a tap belongs in a picture: to a place on its opening and what is around it, large enough for a finger also in a
 * small picture, but never more than halfway to another opening. Its name takes a tap too. The front door keeps to its own
 * size: it is not hit by mistake.
 *
 * @param shown - Where the picture shows the places.
 * @returns The layout.
 */
export const layoutOf = (shown: ShownPlaces): PictureLayout => ({
    ...shown,
    places: new Map(
        shown.places.map(place => {
            const others = shown.places.filter(({ id }) => id !== place.id).map(({ at }) => at);
            return [place.id, { ...place, tap: tapAreaAmong(place.at, [...others, shown.door]) }];
        }),
    ),
});

/** The least a finger hits (px). */
const LEAST_TAP = 24;

/**
 * Whether an opening is too narrow for a finger once the picture is so small that the names have gone. Till then its
 * name takes the tap too; from there on a tap beside it would be one on the front door.
 *
 * @param area - Where a tap belongs to it.
 * @param area.width - Its width.
 * @param area.height - Its height.
 * @returns Whether it is.
 */
export const needsItsName = ({ width, height }: Rect): boolean =>
    Math.min(width, height) * LEAST_UNIT_WITH_NAMES < LEAST_TAP;

/** What a name may take where it stands alone. */
const ALONE = 260;

/**
 * The slot of a name that stands alone: as wide as the picture leaves it.
 *
 * @param layout - The layout of the picture.
 * @param layout.view - The part that is always seen.
 * @param layout.house - The part with the house alone.
 * @param slot - The slot it has among the others.
 * @param beside - Whether its place lies beside the house.
 * @returns The slot.
 */
export function aloneIn({ view: whole, house }: PictureLayout, slot: LabelSlot, beside: boolean): LabelSlot {
    const view = beside ? whole : (house ?? whole);
    const left = slot.x - view.x;
    return { ...slot, width: Math.max(slot.width, Math.min(ALONE, 2 * left, 2 * (view.width - left))) };
}

/** The sky around a small house: to each side, and above it. */
const FREE_SKY = { side: 150, above: 520 } as const;

/** The plan of the small house: the same building with more sky around it, and nothing outside its walls. */
function smallPlan(building: Building): BuildingPlan {
    const plan = drawnPlan(building, () => false);
    const { x, y, width, height } = plan.view;
    const { side, above } = FREE_SKY;
    return { ...plan, view: { x: x - side, y: y - above, width: width + 2 * side, height: height + above } };
}

/** Where the drawing by a plan shows its places. */
const shownBy = (plan: BuildingPlan): ShownPlaces => ({
    view: plan.view,
    house: plan.house,
    door: doorAreaOf(plan),
    doorLabel: plan.doorLabel,
    places: plan.places.flatMap(({ id, opening, label, beside }) => {
        const at = opening === 'gate' ? plan.garage : opening;
        const gate = opening === 'gate' && at ? { gate: gateIn(at) } : {};
        const outdoors = isOutdoors(opening) ? ({ outdoors: true } as const) : {};
        return at ? [{ id, at, ...gate, label, ...(beside ? { alone: beside.label } : {}), ...outdoors }] : [];
    }),
});

/** What the drawn house is drawn by, and its layout. */
export interface DrawnHousePlan {
    readonly plan: BuildingPlan;
    readonly layout: PictureLayout;
}

/** The plans that were asked for: few, and each stays the same object, so what is drawn by it is not drawn anew. */
const known = new Map<string, DrawnHousePlan>();

/**
 * What the drawn house is drawn by.
 *
 * @param building - The Bauform.
 * @param small - Whether it stands small under a large sky, without what lies outside its walls.
 * @param isThere - Whether the place outside with this id is drawn.
 * @returns The plan and the layout; the same object for the same house.
 */
export function drawnHouse(building: Building, small: boolean, isThere: (place: string) => boolean): DrawnHousePlan {
    const outside = small
        ? []
        : BUILDING_PLANS[building].places
              .filter(({ id, opening }) => isOutdoors(opening) && isThere(id))
              .map(({ id }) => id);
    const key = [building, small, ...outside].join(' ');
    let found = known.get(key);
    if (!found) {
        const plan = small ? smallPlan(building) : drawnPlan(building, id => outside.includes(id));
        found = { plan, layout: layoutOf(shownBy(plan)) };
        known.set(key, found);
    }
    return found;
}
