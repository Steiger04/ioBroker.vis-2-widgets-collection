/**
 * The house from the front, in its garden: which parts it is put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/house
 * @remarks
 * Everything about where things are comes from the plan of the drawing and the depths of `houseInSpace`, which also say
 * where the names and the taps go.
 */
import { BUILDING_PLANS, doorAreaOf, drawnPlan, isOutdoors } from '../../../drawing/places';
import { GARAGE_DEPTH, HOUSE_EYE } from '../../houseInSpace';
import type { HouseScene } from '../../renderable';
import { colorsOf } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import { glassOf, lightOf } from '../look/light';
import { frontDoorPart, lockGleamPart } from '../parts/frontDoor';
import { garagePart, gatePart, lampInGarage } from '../parts/garage';
import { freeBeside, roofPart, wallsAround, wallsPart } from '../parts/gabledHouse';
import { groundPart, lawnPart, pathPart, shrubsPart, treesPart } from '../parts/land';
import { besideDoorPart, seasonPart } from '../parts/season';
import { lampBehind, windowPart, type WindowState } from '../parts/window';
import type { Part, Scene } from './scene';

/** The needles of the firs: warmer than those of the drawing, which stand against the sky alone. */
const NEEDLES = ['#4a7c4c', '#598c56', '#6b9d60', '#416f45'] as const;

/** How far the base stands before the wall; the window of the cellar is in it. */
const BASE = 4;

/**
 * The scene of the house.
 *
 * @param scene - What is to be seen.
 * @param scene.building - The Bauform.
 * @param scene.outside - What it is like outside.
 * @param scene.doorUnlocked - Whether the lock of the front door is open.
 * @param scene.places - What the places show.
 * @returns The scene.
 */
export function houseScene({ building, outside, doorUnlocked, places }: HouseScene): Scene {
    const { season, snow, christmas, clouds } = outside;
    const colors = colorsOf(outside);
    const glass = glassOf(outside);
    const plan = drawnPlan(building, () => false);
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
    const frontDoor = (at: Parameters<typeof frontDoorPart>[0]): Part[] => [
        frontDoorPart(at, snow, { door: leafOfDoor, frame, base, wreath, berry }),
        ...(doorUnlocked ? [lockGleamPart(at)] : []),
    ];
    return {
        eye: HOUSE_EYE,
        light: lightOf(outside),
        lamps,
        parts: [
            groundPart(HOUSE_EYE, snow, { ...lawn, hillFar, hillNear }),
            treesPart(
                HOUSE_EYE,
                {
                    trunk,
                    snow,
                    ...(season === 'winter' ? {} : { leaves: [leafDark, leaf, leafLight] }),
                    ...(season === 'spring' ? { blossoms: true } : {}),
                },
                NEEDLES,
            ),
            ...(snow ? [] : [pathPart(), lawnPart(lawn)]),
            shrubsPart(snow),
            wallsPart(inWall, { wall, wood, base }),
            roofPart(snow, { roof, wood, brick, base }),
            ...(garage ? [garagePart(garage, GARAGE_DEPTH, snow, { wallGarage, roof, frame, base })] : []),
            ...(door.height === 'entrance' ? [] : frontDoor({ ...door, height: door.height })),
            ...(season
                ? [besideDoorPart(season, snow, plan.besideDoor), seasonPart(HOUSE_EYE, { season, snow, clouds })]
                : []),
            ...windows,
        ],
    };
}
