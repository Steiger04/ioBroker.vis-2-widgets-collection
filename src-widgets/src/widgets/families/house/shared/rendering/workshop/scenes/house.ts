/**
 * The house from the front, in its garden: which parts it is put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/house
 * @remarks
 * Everything about where things are comes from the plan of the drawing and the depths of `houseInSpace`, which also say
 * where the names and the taps go.
 */
import type { OutsideDescription, PlaceDescription } from '../../../drawing/pictureDescription';
import { BUILDING_PLANS, doorAreaOf, drawnPlan, isOutdoors, type OutdoorArea } from '../../../drawing/places';
import { GARAGE_DEPTH, HOUSE_EYE } from '../../houseInSpace';
import { DRIVING_APART, drivingSheet, drivingWay, gardenGround, mowerStands, TERRACE } from '../../outdoorsInSpace';
import type { HouseScene } from '../../renderable';
import { colorsOf } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import { glassOf, lightOf } from '../look/light';
import { frontDoorPart, lockGleamPart } from '../parts/frontDoor';
import { garagePart, gatePart, lampInGarage } from '../parts/garage';
import { freeBeside, roofPart, wallsAround, wallsPart } from '../parts/gabledHouse';
import { gardenGatePart } from '../parts/gardenGate';
import { groundPart, lawnPart, pathPart, shrubsPart, treesPart, type Taken } from '../parts/land';
import { drivingMowerPart, mowerPart, stationPart } from '../parts/mower';
import { garlandLight, garlandPart, pathLight, pathLightsPart } from '../parts/outdoorLights';
import { raisedBedPart, sprinklerPart } from '../parts/raisedBed';
import { besideDoorPart, parasolPart, seasonPart } from '../parts/season';
import { swagsOf, terraceDoorPart, terraceGround, terracePart, type TerraceGround } from '../parts/terrace';
import { lampBehind, windowPart, type WindowState } from '../parts/window';
import type { Apart, Part, Scene } from './scene';

/** The needles of the firs: warmer than those of the drawing, which stand against the sky alone. */
const NEEDLES = ['#4a7c4c', '#598c56', '#6b9d60', '#416f45'] as const;

/** How far the base stands before the wall; the window of the cellar is in it. */
const BASE = 4;

/** What stands on a piece of ground beside the house. */
interface Outdoors {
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
function terraceWith(
    area: OutdoorArea,
    { light, window = 'closed' }: Omit<PlaceDescription, 'id'>,
    { season, snow, ...outside }: OutsideDescription,
    frame: string,
): Outdoors {
    const ground = terraceGround(area);
    const swags = swagsOf(ground);
    const isLit = light === 'on';
    return {
        parts: [
            terracePart(ground, season, snow),
            ...(light ? [garlandPart(swags, isLit)] : []),
            ...(window === 'closed' ? [] : [terraceDoorPart(ground, window, glassOf(outside), { frame })]),
        ],
        lamps: isLit ? garlandLight(swags) : [],
        taken: [groundOf(ground)],
        floor: [[ground.left + 4, ground.wall + 26, TERRACE.back + 8, TERRACE.front - 8]],
    };
}

/** The garden. */
function gardenWith(
    area: OutdoorArea,
    { light, window, water, mower }: Omit<PlaceDescription, 'id'>,
    { season, snow }: OutsideDescription,
    green: string,
): Outdoors {
    const ground = gardenGround(HOUSE_EYE, area);
    const { bed, lights, gate, sprinkler, station, lawn } = ground;
    const [x, z] = bed.at;
    const isLit = light === 'on';
    const isDriving = mower === 'mowing';
    return {
        parts: [
            raisedBedPart(bed, season, snow),
            ...(light ? [pathLightsPart(lights, isLit, snow)] : []),
            ...(window ? [gardenGatePart(gate, window, snow)] : []),
            ...(water ? [sprinklerPart(sprinkler)] : []),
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
                      cutout: drivingSheet(drivingWay(HOUSE_EYE, ground)),
                  },
              }
            : {}),
    };
}

/**
 * The scene of the house.
 *
 * @param scene - What is to be seen.
 * @param scene.building - The Bauform.
 * @param scene.outside - What it is like outside.
 * @param scene.doorUnlocked - Whether the lock of the front door is open.
 * @param scene.places - What the places show.
 * @param scene.small - Whether the place of the moon is left free.
 * @returns The scene.
 */
export function houseScene({ building, outside, doorUnlocked, places, small }: HouseScene): Scene {
    const { season, snow, christmas, clouds } = outside;
    const colors = colorsOf(outside);
    const glass = glassOf(outside);
    const light = lightOf(outside);
    const there = new Map(places.map(place => [place.id, place]));
    const plan = drawnPlan(building, id => there.has(id));
    const { garage, door } = plan;
    const reported = new Map(
        places.map(({ id, light, window = 'closed' }) => [id, { isLit: light === 'on', open: window }]),
    );
    const stateOf = (id: string): WindowState => reported.get(id) ?? { isLit: false, open: 'closed' };
    const openings = plan.places.flatMap(({ opening }) => (opening === 'gate' || isOutdoors(opening) ? [] : [opening]));
    const inWall = [...openings, doorAreaOf(BUILDING_PLANS[building])];
    const { wall, wood, base, roof, brick, frame, gate, wallGarage } = colors;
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
        return [
            windowPart(
                opening,
                state,
                depth,
                wallsAround(opening, openings),
                freeBeside(opening, inWall),
                { glass, snow, christmas: christmas && opening.interior === 'living' },
                { frame },
            ),
        ];
    });
    const outdoors = plan.places.flatMap(({ id, opening }): Outdoors[] => {
        const place = there.get(id);
        if (!place || !isOutdoors(opening)) {
            return [];
        }
        return [
            opening.outdoors === 'garden'
                ? gardenWith(opening, place, outside, leafLight)
                : terraceWith(opening, place, outside, frame),
        ];
    });
    const taken = outdoors.flatMap(one => one.taken);
    const floors = outdoors.flatMap(one => one.floor ?? []);
    lamps.push(...outdoors.flatMap(one => one.lamps));
    const apart = outdoors.find(one => one.apart)?.apart;
    const hasTerrace = there.has('terrace');
    const frontDoor = (at: Parameters<typeof frontDoorPart>[0]): Part[] => [
        frontDoorPart(at, snow, { door: leafOfDoor, frame, base, wreath, berry }),
        ...(doorUnlocked ? [lockGleamPart(at)] : []),
    ];
    return {
        eye: HOUSE_EYE,
        light: small ? { ...light, sky: { ...light.sky, isMoonless: true } } : light,
        lamps,
        parts: [
            groundPart(HOUSE_EYE, snow, { ...lawn, hillFar, hillNear }, snow ? floors : []),
            treesPart(
                HOUSE_EYE,
                {
                    trunk,
                    snow,
                    ...(season === 'winter' ? {} : { leaves: [leafDark, leaf, leafLight] }),
                    ...(season === 'spring' ? { blossoms: true } : {}),
                },
                NEEDLES,
                taken,
            ),
            ...(snow ? [] : [pathPart(), lawnPart(lawn, taken)]),
            shrubsPart(snow, taken),
            wallsPart(inWall, { wall, wood, base }),
            roofPart(snow, { roof, wood, brick, base }),
            ...(garage ? [garagePart(garage, GARAGE_DEPTH, snow, { wallGarage, roof, frame, base })] : []),
            ...(door.height === 'entrance' ? [] : frontDoor({ ...door, height: door.height })),
            ...(season
                ? [
                      besideDoorPart(season, snow, plan.besideDoor),
                      seasonPart(HOUSE_EYE, { season, snow }, taken, hasTerrace ? 'before' : 'left'),
                  ]
                : []),
            ...(season === 'summer' && !snow && clouds !== 'closed' && !outdoors.length ? [parasolPart()] : []),
            ...outdoors.flatMap(one => one.parts),
            ...windows,
        ],
        ...(apart ? { apart } : {}),
    };
}
