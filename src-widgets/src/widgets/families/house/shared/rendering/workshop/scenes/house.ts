/**
 * The house from the front, in its garden: which parts it is put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/house
 * @remarks
 * Everything about where things are comes from the plan of the drawing and the depths of `houseInSpace`, which also say
 * where the names and the taps go.
 */
import type { OutsideDescription, PlaceDescription } from '../../../drawing/pictureDescription';
import { doorAreaOf, drawnPlan, isOutdoors, type OutdoorArea, type Rect } from '../../../drawing/places';
import { GARAGE_DEPTH, HOUSE_EYE } from '../../houseInSpace';
import { DRIVING_APART, drivingSheet, drivingWay, gardenGround, mowerStands, TERRACE } from '../../outdoorsInSpace';
import type { Eye } from '../../pictureSpace';
import type { HouseScene } from '../../renderable';
import { colorsOf } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import { glassOf, lightOf } from '../look/light';
import {
    BALCONY_DOOR,
    BALCONY_STRING,
    balconyDoorPart,
    balconyPart,
    balconyPostsPart,
    balconySwags,
} from '../parts/balcony';
import { freeBeside, wallsAround } from '../parts/besideOpenings';
import { entranceLock } from '../parts/flats';
import { frontDoorPart, lockGleamPart } from '../parts/frontDoor';
import { garagePart, gatePart, lampInGarage } from '../parts/garage';
import { gardenGatePart } from '../parts/gardenGate';
import { groundPart, lawnPart, pathPart, shrubsPart, treesPart, type Taken } from '../parts/land';
import { drivingMowerPart, mowerPart, stationPart } from '../parts/mower';
import { garlandLight, garlandPart, pathLight, pathLightsPart } from '../parts/outdoorLights';
import { raisedBedPart, sprinklerPart } from '../parts/raisedBed';
import { besideDoorPart, parasolPart, seasonPart } from '../parts/season';
import { swagsOf, terraceDoorPart, terracePart, type TerraceGround } from '../parts/terrace';
import { lampBehind, windowPart, type WindowState } from '../parts/window';
import { FORMS } from './buildings';
import type { Apart, Part, Scene } from './scene';

/** The needles of the firs: warmer than those of the drawing, which stand against the sky alone. */
export const NEEDLES = ['#4a7c4c', '#598c56', '#6b9d60', '#416f45'] as const;

/** How far the base stands before the wall; the window of the cellar is in it. */
const BASE = 4;

/** What stands on a piece of ground beside the house. */
export interface Outdoors {
    readonly parts: readonly Part[];
    readonly lamps: readonly Lamp[];
    readonly taken: Taken;
    /** The ground under its floor; the snow lies on that. */
    readonly floor?: Taken;
    readonly apart?: Apart;
}

/** The ground no tree and no shrub may stand on. */
const groundOf = ({ left, wall }: TerraceGround): Taken[number] => [
    left - 8,
    wall + 26,
    TERRACE.back - 4,
    TERRACE.front,
];

/** The terrace. */
export function terraceWith(
    ground: TerraceGround,
    { light, window = 'closed' }: Omit<PlaceDescription, 'id'>,
    { season, snow, ...outside }: OutsideDescription,
    frame: string,
): Outdoors {
    const swags = swagsOf(ground);
    const isLit = light === 'on';
    return {
        parts: [
            terracePart(ground, season, snow),
            ...(light ? [garlandPart(swags, isLit, 1)] : []),
            ...(window === 'closed' ? [] : [terraceDoorPart(ground, window, glassOf(outside), { frame })]),
        ],
        lamps: isLit ? garlandLight(swags) : [],
        taken: [groundOf(ground)],
        floor: [[ground.left + 4, ground.wall + 26, TERRACE.back + 8, TERRACE.front - 8]],
    };
}

/** What the room of a balcony brings onto it; the balcony itself belongs to the house. */
export function balconyWith({ light }: Omit<PlaceDescription, 'id'>, frame: string): Outdoors {
    const isLit = light === 'on';
    return {
        parts: light ? [balconyPostsPart({ frame }), garlandPart(balconySwags, isLit, BALCONY_STRING)] : [],
        lamps: isLit ? garlandLight(balconySwags, BALCONY_STRING) : [],
        taken: [],
    };
}

/** The garden. */
export function gardenWith(
    area: OutdoorArea,
    { light, window, water, mower }: Omit<PlaceDescription, 'id'>,
    { season, snow }: OutsideDescription,
    green: string,
    eye: Eye = HOUSE_EYE,
): Outdoors {
    const ground = gardenGround(eye, area);
    const { bed, lights, gate, sprinkler, station, lawn } = ground;
    const [x, z] = bed.at;
    const isLit = light === 'on';
    const isDriving = mower === 'mowing';
    return {
        parts: [
            raisedBedPart(bed, { season, snow, plant: 0, dry: false, grown: 1 }),
            ...(light ? [pathLightsPart(lights, isLit, snow, 1)] : []),
            ...(window ? [gardenGatePart(gate, window, snow)] : []),
            ...(water ? [sprinklerPart(sprinkler, true)] : []),
            ...(mower ? [stationPart(station, snow)] : []),
            ...(mower && mower !== 'mowing' ? [mowerPart(mowerStands(ground, mower), mower, snow)] : []),
        ],
        lamps: isLit ? pathLight(lights) : [],
        taken: [
            [x - bed.width / 2 - 1, x + bed.width / 2 + 1, z - bed.deep / 2, z + bed.deep / 2],
            // The shrubs beside the garage would hide the gate.
            [area.x - 10, gate.at[0] + gate.wide + 4, gate.at[1] - 6, -20],
            // Nothing grows high before the mower: it drives over the picture.
            ...(mower ? [[station[0] - 40, lawn.at[0] + lawn.reach + 40, 0, 120] as const] : []),
        ],
        ...(isDriving
            ? {
                  apart: {
                      parts: [drivingMowerPart(lawn.at, DRIVING_APART, green, snow)],
                      cutout: drivingSheet(drivingWay(eye, ground)),
                  },
              }
            : {}),
    };
}

/** The door of the balcony in the plan, as it is in the wall. */
export const inPlan = ({ left, right, bottom, top }: typeof BALCONY_DOOR): Rect => ({
    x: left,
    y: -top,
    width: right - left,
    height: top - bottom,
});

/**
 * The scene of the house.
 *
 * @param scene - What is to be seen.
 * @param scene.building - The Bauform.
 * @param scene.small - Whether it stands small under a sky with a moon of its own.
 * @param scene.outside - What it is like outside.
 * @param scene.doorUnlocked - Whether the lock of the front door is open.
 * @param scene.places - What the places show.
 * @returns The scene.
 */
export function houseScene({ building, small, outside, doorUnlocked, places }: HouseScene): Scene {
    const { season, snow, christmas, clouds } = outside;
    const { inside, grounds, terrace, body } = FORMS[building];
    const colors = colorsOf(outside);
    const glass = glassOf(outside);
    const there = new Map(places.map(place => [place.id, place]));
    const plan = drawnPlan(building, id => there.has(id));
    const { garage, door } = plan;
    const isFlat = building === 'flat';
    const stateOf = (id: string): WindowState => {
        const { light, window = 'closed' } = there.get(id) ?? {};
        return { isLit: light === 'on', open: window };
    };
    const openings = plan.places.flatMap(({ opening }) => (opening === 'gate' || isOutdoors(opening) ? [] : [opening]));
    const balconyDoor = isFlat ? [inPlan(BALCONY_DOOR)] : [];
    const inWall = [...openings, ...(isFlat ? [] : [doorAreaOf(plan)]), ...balconyDoor];
    const { base, roof, frame, gate, wallGarage } = colors;
    const { leaf, leafDark, leafLight, trunk, groundFar, groundNear, hillFar, hillNear } = colors;
    const { door: leafOfDoor, wreath, berry } = colors;
    const lawn = { groundFar, groundNear, rests: season === 'winter' };
    const lamps: Lamp[] = [];
    const windows = plan.places.flatMap(({ id, opening }): Part[] => {
        if (isOutdoors(opening)) {
            return [];
        }
        const state = stateOf(id);
        if (opening === 'gate') {
            if (garage && state.isLit) {
                lamps.push(lampInGarage(garage, GARAGE_DEPTH, state.open));
            }
            return garage ? [gatePart(garage, GARAGE_DEPTH, state, glass, { gate, roof })] : [];
        }
        const depth = opening.make === 'low' ? BASE : 0;
        if (state.isLit) {
            lamps.push(lampBehind(opening, depth));
        }
        const isLiving = opening.interior === 'living';
        // The living room of the flat reaches as far as the door of its balcony, or that led nowhere.
        const beyond = isFlat && isLiving ? { beyond: inside.right - opening.x - opening.width } : {};
        return [
            windowPart(
                opening,
                state,
                depth,
                { ...wallsAround(opening, openings, inside), ...beyond },
                freeBeside(opening, inWall),
                { glass, snow, christmas: christmas && isLiving },
                { frame },
            ),
        ];
    });
    const outdoors = plan.places.flatMap(({ id, opening }): Outdoors[] => {
        const place = there.get(id);
        if (!place || !isOutdoors(opening)) {
            return [];
        }
        switch (opening.make) {
            case 'bed':
                return [gardenWith(opening, place, outside, leafLight)];
            case 'balcony':
                return [balconyWith(place, frame)];
            case 'pergola':
                return [terraceWith(terrace(opening), place, outside, frame)];
        }
    });
    const taken = outdoors.flatMap(one => one.taken);
    const floors = outdoors.flatMap(one => one.floor ?? []);
    lamps.push(...outdoors.flatMap(one => one.lamps));
    const apart = outdoors.find(one => one.apart)?.apart;
    const hasTerrace = there.has('terrace');
    const { height } = door;
    return {
        eye: HOUSE_EYE,
        light: lightOf(outside, !small),
        lamps,
        parts: [
            groundPart(HOUSE_EYE, grounds, snow, { ...lawn, hillFar, hillNear }, snow ? floors : []),
            treesPart(
                HOUSE_EYE,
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
            ...(snow
                ? []
                : [pathPart({ door: grounds.door ?? 0, drive: grounds.drive }), lawnPart(grounds, lawn, taken)]),
            shrubsPart(grounds.shrubs, snow, taken),
            ...body({ plan, openings: inWall, outside, glass, colors }),
            ...(garage ? [garagePart(garage, GARAGE_DEPTH, snow, { wallGarage, roof, frame, base })] : []),
            ...(height === 'entrance'
                ? []
                : [frontDoorPart({ ...door, height }, snow, { door: leafOfDoor, frame, base, wreath, berry })]),
            ...(doorUnlocked ? [lockGleamPart(height === 'entrance' ? entranceLock(door) : { ...door, height })] : []),
            ...(isFlat
                ? [
                      balconyPart(season, snow, { frame, base }),
                      balconyDoorPart(stateOf('balcony').open, glass, { frame }),
                  ]
                : []),
            ...(season
                ? [
                      besideDoorPart(season, snow, plan.besideDoor),
                      seasonPart(HOUSE_EYE, grounds, { season, snow }, taken, hasTerrace ? 'before' : 'beside'),
                  ]
                : []),
            // Not beside a terrace, which has its own shade; a garden takes the summer to its side.
            ...(season === 'summer' && !snow && clouds !== 'closed' && !taken.length
                ? [parasolPart(grounds.parasol)]
                : []),
            ...outdoors.flatMap(one => one.parts),
            ...windows,
        ],
        ...(apart ? { apart } : {}),
    };
}
