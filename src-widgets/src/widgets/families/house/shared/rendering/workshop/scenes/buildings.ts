/**
 * The three Bauformen: what each is built of, and the land it stands on.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/buildings
 * @remarks
 * The rooms, the front door, the garage and what lies beside the house are the same for all of them (`house`).
 */
import type { Building } from '../../../deviceList';
import type { OutsideDescription } from '../../../drawing/pictureDescription';
import { doorAreaOf, type BuildingPlan, type OutdoorArea, type Rect } from '../../../drawing/places';
import type { Colors } from '../look/colors';
import type { Glass } from '../look/light';
import { BUNGALOW_WALL, bungalowWallsPart, hippedRoofPart, INSIDE_BUNGALOW } from '../parts/bungalow';
import { entrancePart, flatRoofPart, flatsWallsPart, INSIDE_FLAT, neighboursPart } from '../parts/flats';
import { INSIDE_HOUSE, roofPart, wallsPart } from '../parts/gabledHouse';
import type { Grounds } from '../parts/land';
import type { TerraceGround } from '../parts/terrace';
import type { Part } from './scene';

/** What the body of a building is put together from. */
export interface BodyLook {
    readonly plan: BuildingPlan;
    /** The openings in its front. */
    readonly openings: readonly Rect[];
    readonly outside: OutsideDescription;
    readonly glass: Glass;
    readonly colors: Colors;
}

/** A Bauform. */
export interface Form {
    /** Between its outer walls. */
    readonly inside: { readonly left: number; readonly right: number };
    readonly grounds: Grounds;
    /** The ground of a terrace beside it, up to its wall. */
    readonly terrace: (area: OutdoorArea) => TerraceGround;
    /** Its walls and its roof. */
    readonly body: (look: BodyLook) => readonly Part[];
}

/** The wall of the house stands a little further out than the drawing has it: by its base. */
const BASE = 11;

/** What the terrace of the bungalow leaves free of its ground: the picture ends close beside it. */
const FREE = 6;

const terrace = ({ x, width }: OutdoorArea): TerraceGround => ({ left: x, wall: x + width - BASE });

/** The three of them. */
export const FORMS: Readonly<Record<Building, Form>> = {
    house: {
        inside: INSIDE_HOUSE,
        grounds: {
            door: -41,
            drive: { left: 184, right: 288 },
            footprint: [
                [-238, 176, 5],
                [166, 306, -30],
            ],
            growth: 1,
            shrubs: [
                [66, 13, 13],
                [96, 17, 14],
                [130, 15, 13],
                [156, 11, 15],
                [-222, 13, 13],
                [316, 20, -50],
                [338, 14, -30],
            ],
            parasol: [-352, 118],
            snowman: { beside: [-188, 236, 1], before: [122, 92, 0.7] },
        },
        terrace,
        body: ({ openings, outside: { snow }, colors: { wall, wood, base, roof, brick } }) => [
            wallsPart(openings, { wall, wood, base }),
            roofPart(snow, { roof, wood, brick, base }),
        ],
    },
    bungalow: {
        inside: INSIDE_BUNGALOW,
        grounds: {
            door: 33,
            drive: { left: 203, right: 305 },
            footprint: [
                [-314, 200, 5],
                [186, 326, -30],
            ],
            // A low house stands among lower trees, or they would press it down.
            growth: 0.8,
            shrubs: [
                [-262, 12, 13],
                [-232, 15, 14],
                [-204, 11, 14],
                [-78, 13, 13],
                [-50, 15, 14],
                [-20, 11, 15],
                [124, 12, 13],
                [152, 14, 14],
                [336, 18, -50],
                [356, 13, -30],
            ],
            parasol: [-386, 126],
            snowman: { beside: [-188, 236, 0.72], before: [142, 92, 0.66] },
        },
        terrace: ({ x }) => ({ left: x + FREE, wall: BUNGALOW_WALL }),
        body: ({ openings, outside: { snow }, colors: { wall, wood, base, roof, brick, frame } }) => [
            bungalowWallsPart(openings, { wall, wood, base }),
            hippedRoofPart(snow, { roof, frame, brick, base }),
        ],
    },
    flat: {
        inside: INSIDE_FLAT,
        grounds: {
            door: -22,
            footprint: [[-270, 270, 8]],
            growth: 1,
            // A hedge along the base, open where the entrance and what stands beside it are.
            shrubs: [
                ...Array.from({ length: 8 }, (_, index) => [-236 + index * 21, 13 + (index % 3), 8] as const),
                ...Array.from({ length: 8 }, (_, index) => [92 + index * 21, 13 + ((index + 1) % 3), 8] as const),
            ],
            parasol: [-372, 118],
            snowman: { beside: [-188, 236, 1], before: [120, 92, 0.7] },
        },
        terrace,
        body: ({ plan, openings, outside: { snow }, glass, colors }) => {
            const { wall, wood, base, frame, roof, door } = colors;
            const entrance = doorAreaOf(plan);
            return [
                flatsWallsPart(openings, entrance, snow, { wall, wood, base, frame }),
                flatRoofPart(snow, { roof }),
                neighboursPart(snow, glass, { frame }),
                entrancePart(entrance, snow, glass, { door, frame, roof, base }),
            ];
        },
    },
};
