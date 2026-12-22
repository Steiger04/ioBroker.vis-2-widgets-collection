/**
 * A place outside from near, as the widget of its room shows it: the terrace at its wall, the garden, the balcony.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/roomOutdoors
 * @remarks
 * The places are those beside the house (`house`), so a terrace looks in both as it is. Around them is what their drawing
 * has there: the wall of the house and the land, or the window the balcony lies before. That window belongs to another
 * room and says nothing: it stays dark. No other window of the household is there, nor the garage: what they said would not be known.
 */
import type { DayPhase } from '../../../drawing/dayPhase';
import { BEHIND_BALCONY, BUILDING_PLANS, doorAreaOf } from '../../../drawing/places';
import type { OutsideDescription } from '../../../drawing/pictureDescription';
import { NEAR_PLACES } from '../../roomInSpace';
import type { RoomOutdoorsScene } from '../../roomScene';
import type { Eye } from '../../pictureSpace';
import { colorsOf } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import { glassOf, lightOf } from '../look/light';
import { BALCONY_DOOR, balconyDoorPart, balconyPart } from '../parts/balcony';
import { freeBeside, wallsAround } from '../parts/besideOpenings';
import { terraceDoorwayPart, terraceWallPart } from '../parts/besideTerrace';
import { flatRoofPart, flatsWallsPart, INSIDE_FLAT, neighboursPart } from '../parts/flats';
import { groundPart, lawnPart, shrubsPart, treesPart, type Grounds, type Taken } from '../parts/land';
import { seasonPart } from '../parts/season';
import { windowPart } from '../parts/window';
import { balconyWith, gardenWith, inPlan, NEEDLES, terraceWith, type Outdoors } from './house';
import type { Part, Scene } from './scene';

/** Further away than anything is seen. */
const NOWHERE = -5000;

/** The land of a place that has neither a path nor a drive to it. */
const OPEN_LAND: Grounds = {
    door: NOWHERE,
    footprint: [],
    // From near the crowns of the trees and the sky are to be seen, as the drawing has them.
    growth: 0.66,
    hills: 0.52,
    shrubs: [],
    parasol: [NOWHERE, 0],
    snowman: { beside: [NOWHERE, 0, 1], before: [NOWHERE, 0, 1] },
};

/** The land around a place, with what the season brings. */
function landAround(
    eye: Eye,
    grounds: Grounds,
    outside: OutsideDescription,
    { taken, floor = [] }: Pick<Outdoors, 'taken' | 'floor'>,
    isSeen: Readonly<Record<'lawn', boolean>>,
): Part[] {
    const { season, snow } = outside;
    const { leaf, leafDark, leafLight, trunk, groundFar, groundNear, hillFar, hillNear } = colorsOf(outside);
    const lawn = { groundFar, groundNear, rests: season === 'winter' };
    return [
        groundPart(eye, grounds, snow, { ...lawn, hillFar, hillNear }, snow ? floor : []),
        treesPart(
            eye,
            grounds.growth,
            {
                trunk,
                snow,
                ...(season === 'winter' ? {} : { leaves: [leafDark, leaf, leafLight] }),
                ...(season === 'spring' ? { blossoms: true } : {}),
            },
            NEEDLES,
            taken,
        ),
        ...(snow || !isSeen.lawn ? [] : [lawnPart(grounds, lawn, taken)]),
        ...(grounds.shrubs.length ? [shrubsPart(grounds.shrubs, snow, taken)] : []),
        ...(season && isSeen.lawn ? [seasonPart(eye, grounds, { season, snow }, taken, 'beside')] : []),
    ];
}

/** The other way round: what lies to the left of a wall lies to its right. */
const mirroredTaken = (taken: Taken): Taken => taken.map(([left, right, back, front]) => [-right, -left, back, front]);

const mirroredLamp = (lamp: Lamp): Lamp =>
    'at' in lamp ? { ...lamp, at: [-lamp.at[0], lamp.at[1], lamp.at[2]] } : lamp;

function mirrored({ parts, lamps, taken, floor }: Outdoors): Outdoors {
    return {
        parts: parts.map(part => ({ ...part, key: `mirrored ${part.key}`, isMirrored: true })),
        lamps: lamps.map(mirroredLamp),
        taken: mirroredTaken(taken),
        ...(floor ? { floor: mirroredTaken(floor) } : {}),
    };
}

/**
 * What the wall behind a balcony is painted with where it is not day: from near there is nothing beside it to tell the
 * colour of the light from its own, and its white frames would drown in it (`roomWindow` does the same).
 */
const WALLS: Readonly<Partial<Record<DayPhase, string>>> = { evening: '#c8d7df', night: '#bfbab2' };

/** What is there around a place, and the place. */
type Around = (scene: RoomOutdoorsScene) => Pick<Outdoors, 'parts' | 'lamps' | 'apart'>;

const PLACES: Readonly<Record<RoomOutdoorsScene['place'], Around>> = {
    pergola: ({ outside, ...state }) => {
        const { eye, area } = NEAR_PLACES.pergola;
        const { wood, base, frame } = colorsOf(outside);
        const corner = area.x;
        // At the house it lies to the left of its wall; here the wall is to the left of it.
        const terrace = mirrored(terraceWith({ left: -corner - area.width, wall: -corner }, state, outside, frame));
        const grounds: Grounds = { ...OPEN_LAND, footprint: [[NOWHERE, corner, 8]] };
        const isClosed = (state.window ?? 'closed') === 'closed';
        return {
            lamps: terrace.lamps,
            parts: [
                ...landAround(eye, grounds, outside, terrace, { lawn: true }),
                terraceWallPart(corner, outside.snow, { wood, base }),
                terraceDoorwayPart(corner, isClosed, glassOf(outside), { frame }),
                ...terrace.parts,
            ],
        };
    },
    bed: ({ outside, ...state }) => {
        const { eye, area } = NEAR_PLACES.bed;
        const { leafLight } = colorsOf(outside);
        const garden = gardenWith({ outdoors: 'garden', make: 'bed', ...area }, state, outside, leafLight, eye);
        return { ...garden, parts: [...landAround(eye, OPEN_LAND, outside, garden, { lawn: true }), ...garden.parts] };
    },
    balcony: ({ outside, ...state }) => {
        const { eye } = NEAR_PLACES.balcony;
        const { phase, season, snow, christmas } = outside;
        const colors = colorsOf(outside);
        const { wood, base, frame, roof } = colors;
        const wall = WALLS[phase] ?? colors.wall;
        const glass = glassOf(outside);
        const balcony = balconyWith(state, frame);
        const inWall = [BEHIND_BALCONY, inPlan(BALCONY_DOOR)];
        return {
            lamps: balcony.lamps,
            parts: [
                ...landAround(eye, OPEN_LAND, outside, { taken: [] }, { lawn: false }),
                flatsWallsPart(inWall, doorAreaOf(BUILDING_PLANS.flat), snow, { wall, wood, base, frame }),
                flatRoofPart(snow, { roof }),
                neighboursPart(snow, glass, { frame }),
                windowPart(
                    BEHIND_BALCONY,
                    { isLit: false, open: 'closed' },
                    0,
                    {
                        ...wallsAround(BEHIND_BALCONY, [BEHIND_BALCONY], INSIDE_FLAT),
                        beyond: INSIDE_FLAT.right - BEHIND_BALCONY.x - BEHIND_BALCONY.width,
                    },
                    freeBeside(BEHIND_BALCONY, inWall),
                    { glass, snow, christmas },
                    { frame },
                ),
                balconyPart(season, snow, { frame, base }),
                balconyDoorPart(state.window ?? 'closed', glass, { frame }),
                ...balcony.parts,
            ],
        };
    },
};

/**
 * The scene of a room outside the walls.
 *
 * @param scene - What is to be seen.
 * @returns The scene.
 */
export function roomOutdoorsScene(scene: RoomOutdoorsScene): Scene {
    return {
        eye: NEAR_PLACES[scene.place].eye,
        light: lightOf(scene.outside, true),
        ...PLACES[scene.place](scene),
    };
}
