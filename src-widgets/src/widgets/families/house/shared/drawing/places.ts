/**
 * The places of the three Bauformen: where a room stands in the drawn house (ADR-0147).
 *
 * @module widgets/families/house/shared/drawing/places
 * @remarks
 * A place is named by where it lies, not by the room that may stand there. Its id is stored in the device list
 * (`HouseRoom.places`) and stays from the first release on. Its window, its interior and its light on the ground are
 * drawn for it; the name of its room stands in a slot of its own, wide enough that two names never meet.
 *
 * A place outside the walls is there only with a room: the terrace on one side of the house, the garden on the other,
 * the balcony of the flat. A dark window belongs to a house, a terrace nobody has does not. What a picture draws of a Bauform, and how far it reaches,
 * says {@link drawnPlan}; {@link BUILDING_PLANS} names every place there can be.
 *
 * Measures are units of the drawing: the ground lies at 0, upwards is negative. Pure.
 */
import type { Building, DeviceList, HouseRoom } from '../deviceList';

/** What is to be seen behind a lit window. */
export type Interior = 'study' | 'bath' | 'bedroom' | 'children' | 'kitchen' | 'hall' | 'living' | 'laundry';

/** A rectangle of the drawing: its upper left corner and its size. */
export interface Rect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** How a window is made. */
export interface WindowShape extends Rect {
    /** How many panes stand beside each other. */
    readonly panes: number;
    /** `pane`: with a crossbar and a sash that swings; `narrow`: beside the door; `low`: of the cellar. */
    readonly make: 'pane' | 'narrow' | 'low';
    readonly interior: Interior;
}

/** A place outside the walls: the ground it takes. */
export interface OutdoorArea extends Rect {
    /** What it is; a balcony is the terrace of a flat. */
    readonly outdoors: 'terrace' | 'garden';
    /**
     * `pergola`: a deck on the ground, its right end at the wall; `balcony`: on the railing of the flat; `bed`: the
     * lawn around a raised bed.
     */
    readonly make: 'pergola' | 'balcony' | 'bed';
}

/** Where the name of a room stands: the middle of its upper edge and the most it may take. */
export interface LabelSlot {
    readonly x: number;
    readonly y: number;
    readonly width: number;
}

/** The light a room throws on the ground before the house. */
export interface Spill {
    readonly x: number;
    readonly width: number;
    readonly y: number;
    readonly length: number;
    readonly opacity: number;
}

/** A place of a Bauform. */
export interface Place {
    readonly id: string;
    /** Its window, the gate of the garage, or the ground it takes outside. */
    readonly opening: WindowShape | 'gate' | OutdoorArea;
    readonly label: LabelSlot;
    /** What lies beside the house. */
    readonly beside?: {
        /** How far to its side the picture reaches for it. */
        readonly edge: number;
        /** Where its name stands while the picture shows the house alone, when it has to be read all the same. */
        readonly label: LabelSlot;
    };
    /** None where no light reaches the ground. */
    readonly spill?: Spill;
}

/** What a Bauform is drawn in. */
export interface BuildingPlan {
    /** The part of the drawing a picture shows. */
    readonly view: Rect;
    /** The part a picture shows that is too small for what lies beside the house; none where nothing does. */
    readonly house?: Rect;
    /** The middle of the building and its width, which the garden stands around. */
    readonly middle: number;
    readonly places: readonly Place[];
    /** The garage beside it. */
    readonly garage?: Rect;
    /** The middle of the front door's sill and its height; `entrance` is the one of a block of flats. */
    readonly door: { readonly x: number; readonly y: number; readonly height: number | 'entrance' };
    /** Where the season puts something beside it. */
    readonly besideDoor: { readonly x: number; readonly y: number };
    /** The name of the front door. */
    readonly doorLabel: LabelSlot;
}

/** How wide the front door is with its frame; the one of a block of flats has a height of its own. */
const DOOR = { width: 72, frame: 7, entrance: { width: 76, height: 94 } } as const;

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

/**
 * Where a tap belongs to the front door.
 *
 * @param plan - The plan of the Bauform.
 * @param plan.door - Its door.
 * @returns The area in the drawing.
 */
export function doorAreaOf({ door }: Pick<BuildingPlan, 'door'>): Rect {
    const { x, y, height } = door;
    const size = height === 'entrance' ? DOOR.entrance : { width: DOOR.width, height: height + DOOR.frame };
    return { x: x - size.width / 2, y: y - size.height, ...size };
}

/**
 * Where a tap belongs to a place: its opening and what is around it, large enough for a finger also in a small
 * picture, but never more than halfway to another opening. Its name takes a tap too. The front door keeps to its own
 * size: it is not hit by mistake.
 *
 * @param plan - The plan of the Bauform.
 * @param place - The place.
 * @returns The area in the drawing; `undefined` without an opening.
 */
export function tapAreaOf(plan: Pick<BuildingPlan, 'garage' | 'door' | 'places'>, place: Place): Rect | undefined {
    const openingOf = (one: Place['opening']): Rect | undefined => (one === 'gate' ? plan.garage : one);
    const at = openingOf(place.opening);
    if (!at) {
        return undefined;
    }
    const own = spansOf(at);
    const grown = own.map(span => widened(span, Math.max(TAP.margin, (TAP.edge - (span[1] - span[0])) / 2)));
    const others = [
        ...plan.places.filter(one => one.id !== place.id).map(one => openingOf(one.opening)),
        doorAreaOf(plan),
    ].filter(one => !!one);
    for (const other of others.map(spansOf)) {
        // Two openings part where more lies between them, the same for both.
        const axis = between(own[0], other[0]) >= between(own[1], other[1]) ? 0 : 1;
        grown[axis] = halfwayTo(grown[axis], own[axis], other[axis]);
    }
    const [[x, right], [y, bottom]] = grown;
    return { x, y, width: right - x, height: bottom - y };
}

/** The least a finger hits (px). */
const LEAST_TAP = 24;

/**
 * Whether an opening is too narrow for a finger once the picture is so small that the names have gone. Till then its
 * name takes the tap too; from there on a tap beside it would be one on the front door.
 *
 * @param area - Where a tap belongs to it, see {@link tapAreaOf}.
 * @param area.width - Its width.
 * @param area.height - Its height.
 * @returns Whether it is.
 */
export const needsItsName = ({ width, height }: Rect): boolean =>
    Math.min(width, height) * LEAST_UNIT_WITH_NAMES < LEAST_TAP;

const win = (
    interior: Interior,
    [x, y, width, height]: readonly [number, number, number, number],
    panes = 2,
    make: WindowShape['make'] = 'pane',
): WindowShape => ({ interior, x, y, width, height, panes, make });

const slot = (x: number, y: number, width: number): LabelSlot => ({ x, y, width });

/** A place outside the walls. */
const outdoors = (
    area: OutdoorArea['outdoors'],
    make: OutdoorArea['make'],
    [x, y, width, height]: readonly [number, number, number, number],
): OutdoorArea => ({ outdoors: area, make, x, y, width, height });

const spill = (x: number, width: number, y: number, length: number, opacity = 1): Spill => ({
    x,
    width,
    y,
    length,
    opacity,
});

/** The balcony of the flat, and the window it lies before. */
export const BALCONY = outdoors('terrace', 'balcony', [126, -132, 118, 24]);
export const BEHIND_BALCONY = win('living', [136, -190, 92, 58], 3);

/** The three Bauformen. */
export const BUILDING_PLANS: Readonly<Record<Building, BuildingPlan>> = {
    house: {
        view: { x: -306, y: -496, width: 668, height: 556 },
        middle: 28,
        garage: { x: 170, y: -112, width: 130, height: 112 },
        door: { x: -41, y: -18, height: 104 },
        besideDoor: { x: 24, y: 6 },
        doorLabel: slot(-41, -62, 88),
        places: [
            { id: 'attic', opening: win('study', [-72, -348, 84, 58]), label: slot(-30, -282, 190) },
            { id: 'upperLeft', opening: win('bath', [-204, -238, 56, 62], 1), label: slot(-177, -170, 110) },
            { id: 'upperMiddle', opening: win('bedroom', [-104, -238, 92, 62]), label: slot(-49, -170, 138) },
            { id: 'upperRight', opening: win('children', [38, -238, 92, 62]), label: slot(91, -170, 138) },
            {
                id: 'lowerLeft',
                opening: win('kitchen', [-204, -128, 92, 66]),
                label: slot(-158, -56, 116),
                spill: spill(-204, 92, 4, 120, 0.85),
            },
            {
                id: 'besideDoor',
                opening: win('hall', [6, -122, 18, 84], 1, 'narrow'),
                label: slot(22, -12, 104),
                spill: spill(6, 20, 6, 90, 0.8),
            },
            {
                id: 'lowerRight',
                opening: win('living', [42, -140, 112, 82], 3),
                label: slot(98, -52, 134),
                spill: spill(42, 112, 4, 132),
            },
            {
                id: 'cellar',
                opening: win('laundry', [-196, -31, 74, 21], 2, 'low'),
                label: slot(-159, 4, 150),
                spill: spill(-196, 74, 6, 84),
            },
            { id: 'garage', opening: 'gate', label: slot(235, 4, 150), spill: spill(188, 98, 2, 90) },
            {
                id: 'terrace',
                opening: outdoors('terrace', 'pergola', [-390, -120, 168, 122]),
                label: slot(-312, 20, 150),
                beside: { edge: -420, label: slot(-223, -342, 150) },
            },
            {
                id: 'garden',
                opening: outdoors('garden', 'bed', [310, -60, 230, 106]),
                label: slot(444, -106, 150),
                beside: { edge: 566, label: slot(279, -342, 150) },
            },
        ],
    },
    bungalow: {
        view: { x: -354, y: -440, width: 708, height: 500 },
        middle: 0,
        garage: { x: 190, y: -112, width: 128, height: 112 },
        door: { x: 33, y: -18, height: 98 },
        besideDoor: { x: 88, y: 8 },
        doorLabel: slot(33, -60, 74),
        places: [
            {
                id: 'farLeft',
                opening: win('bedroom', [-284, -112, 86, 64]),
                label: slot(-241, -42, 130),
                spill: spill(-282, 86, 4, 110),
            },
            {
                id: 'left',
                opening: win('bath', [-168, -112, 46, 64], 1),
                label: slot(-145, -146, 130),
                spill: spill(-168, 46, 4, 100),
            },
            {
                id: 'middle',
                opening: win('kitchen', [-94, -112, 80, 64]),
                label: slot(-60, -42, 112),
                spill: spill(-94, 80, 4, 110),
            },
            {
                id: 'besideDoor',
                opening: win('hall', [76, -118, 16, 96], 1, 'narrow'),
                label: slot(60, -146, 130),
                spill: spill(74, 18, 6, 90, 0.8),
            },
            {
                id: 'right',
                opening: win('living', [108, -112, 70, 78]),
                label: slot(138, -36, 136),
                spill: spill(104, 74, 4, 120),
            },
            { id: 'garage', opening: 'gate', label: slot(254, 4, 140), spill: spill(206, 96, 2, 90) },
            {
                id: 'terrace',
                opening: outdoors('terrace', 'pergola', [-454, -100, 150, 104]),
                label: slot(-379, 20, 150),
                beside: { edge: -480, label: slot(-271, -270, 150) },
            },
            {
                id: 'garden',
                opening: outdoors('garden', 'bed', [330, -60, 230, 106]),
                label: slot(464, -106, 150),
                beside: { edge: 586, label: slot(271, -270, 150) },
            },
        ],
    },
    flat: {
        view: { x: -314, y: -484, width: 628, height: 544 },
        middle: 0,
        door: { x: -22, y: 0, height: 'entrance' },
        besideDoor: { x: 40, y: 8 },
        doorLabel: slot(-22, -54, 96),
        places: [
            {
                id: 'farLeft',
                opening: win('kitchen', [-226, -190, 68, 52]),
                label: slot(-192, -132, 124),
                spill: spill(-226, 68, 4, 120, 0.5),
            },
            { id: 'left', opening: win('bath', [-128, -190, 42, 52], 1), label: slot(-107, -224, 110) },
            {
                id: 'middle',
                opening: win('bedroom', [-56, -190, 70, 52]),
                label: slot(-21, -132, 124),
                spill: spill(-56, 70, 4, 110, 0.3),
            },
            {
                id: 'right',
                opening: win('children', [44, -190, 60, 52]),
                label: slot(64, -224, 110),
                spill: spill(44, 60, 4, 110, 0.35),
            },
            {
                id: 'farRight',
                opening: BEHIND_BALCONY,
                label: slot(182, -224, 112),
                spill: spill(136, 92, 4, 120, 0.5),
            },
            {
                id: 'balcony',
                opening: BALCONY,
                label: slot(182, -108, 130),
            },
        ],
    },
};

/**
 * Whether a place lies outside the walls.
 *
 * @param opening - What the place is.
 * @returns Whether it does.
 */
export const isOutdoors = (opening: Place['opening']): opening is OutdoorArea =>
    opening !== 'gate' && 'outdoors' in opening;

/**
 * Whether a place is the garden: there the garden devices of its room are drawn.
 *
 * @param opening - What the place is; none for a room without one.
 * @returns Whether it is.
 */
export const isGarden = (opening: Place['opening'] | undefined): boolean =>
    !!opening && isOutdoors(opening) && opening.outdoors === 'garden';

/**
 * The place a room has.
 *
 * @param room - The room.
 * @param room.places - Its places by Bauform.
 * @param building - The Bauform.
 * @returns The place; none where the room has none, or one the Bauform does not have.
 */
export const placeOf = ({ places }: Pick<HouseRoom, 'places'>, building: Building): Place | undefined =>
    BUILDING_PLANS[building].places.find(({ id }) => id === places[building]);

/**
 * The plan a picture is drawn by: the places in the house, those outside that are asked for, and the view as wide as
 * they need it. Without one outside it is the house alone.
 *
 * @param building - The Bauform.
 * @param isThere - Whether the place outside with this id is drawn.
 * @returns The plan.
 */
export function drawnPlan(building: Building, isThere: (place: string) => boolean): BuildingPlan {
    const plan = BUILDING_PLANS[building];
    const places = plan.places.filter(({ id, opening }) => !isOutdoors(opening) || isThere(id));
    const { view } = plan;
    const edges = places.flatMap(({ beside }) => (beside ? [beside.edge] : []));
    const left = Math.min(view.x, ...edges);
    const right = Math.max(view.x + view.width, ...edges);
    return {
        ...plan,
        places,
        ...(edges.length ? { view: { ...view, x: left, width: right - left }, house: view } : {}),
    };
}

/**
 * The rooms by their place. A place the Bauform does not have, such as „Nicht im Bild“, is none.
 *
 * @param list - The device list.
 * @param list.rooms - Its rooms.
 * @param list.building - Its Bauform.
 * @returns The room of each taken place.
 */
export function roomsByPlace({
    rooms,
    building,
}: Pick<DeviceList, 'rooms' | 'building'>): ReadonlyMap<string, HouseRoom> {
    const taken = new Map<string, HouseRoom>();
    const { places } = BUILDING_PLANS[building];
    for (const room of rooms) {
        const place = room.places[building];
        if (place && !taken.has(place) && places.some(({ id }) => id === place)) {
            taken.set(place, room);
        }
    }
    return taken;
}
