/**
 * The beds of the widget „Garten“: behind the house, or on the balcony of a flat; which parts they are put together from.
 *
 * @module widgets/families/house/shared/rendering/workshop/scenes/garden
 * @remarks
 * Where everything stands follows from where the drawing has it (`gardenInSpace`), so one plate, one tap and one way of a
 * mower belong to both pictures. What a part is built from is told in measures of its own and then stands there, so a bed
 * that has dried is built anew and no other.
 */
import { PATH_FEET, SHED } from '../../../drawing/gardenPlan';
import type { DayPhase } from '../../../drawing/dayPhase';
import {
    BED_BOX,
    BED_SPRINKLER,
    bedStand,
    GARDEN_EYE,
    mowerStand,
    mowerWay,
    standAt,
    type Stand,
} from '../../gardenInSpace';
import type { BedsScene, PlaceInScene } from '../../gardenScene';
import { DRIVING_APART, drivingSheet, type Foot } from '../../outdoorsInSpace';
import { colorsOf } from '../look/colors';
import type { Bulb, Lamp, WindowLamp } from '../look/lampLight';
import { glassOf, lightOf } from '../look/light';
import { BALCONY_LIGHTS, balconyFloorPart, balconyHooksPart, railingPart, swagsAbove } from '../parts/balconyFloor';
import { barrelPart } from '../parts/barrel';
import {
    deckPart,
    firsBehindPart,
    gardenTreesPart,
    steppingStonesPart,
    underStones,
    type Deck,
} from '../parts/gardenLand';
import { doorBehindPart, lightBehindDoor, roofBehindPart, wallsBehindPart } from '../parts/houseBehind';
import { groundPart, lawnPart, type Taken } from '../parts/land';
import { drivingMowerPart, mowerPart, stationPart } from '../parts/mower';
import { garlandLight, garlandPart, pathLight, pathLightsPart } from '../parts/outdoorLights';
import { raisedBedPart, sprinklerPart } from '../parts/raisedBed';
import { shedPart } from '../parts/shed';
import { swagsOf, terracePart } from '../parts/terrace';
import { mirrored, placed, type Part, type Scene } from './scene';

/** The corner of the house: the foot of its wall. */
const CORNER: Stand = { at: [-416, 0, -220], size: 1 };

/** The terrace beside it: built to the left of a wall and stood there mirrored. */
const TERRACE = { ground: { left: -175, wall: 0 }, stands: { at: [-416, 0, -170], size: 1.3 } } as const;

/** What the terrace covers, and the deck that goes on from it before the door. */
const TERRACE_FLOOR = [-424, -186, -350, -120] as const;
const DECK: Deck = { left: -600, right: -416, back: -214, front: -118, high: 9.1, board: 21.27 };

/** The land behind the house: its wall stands on it, and no path leads through it. */
const GROUNDS = { footprint: [[-1800, -410, -214]] } as const;

/** How far below a balcony the land lies. */
const BELOW = 150;

/** The lights along the path, and how large they are. */
const PATH = {
    feet: PATH_FEET.map((spot): Foot => {
        const { at } = standAt(spot);
        return [at[0], at[2]];
    }),
    size: 0.86,
} as const;

/** Lower than the lawn the mowers drive on: a picture of its own lies over all of this one, plants before it too. */
const GROWN = 0.74;

/** How bright a sign is that is read at every hour: the water in the window of a barrel. */
const BRIGHT: Readonly<Record<DayPhase, number>> = { day: 1, evening: 0.86, night: 0.68 };

/** The boards of the balcony: against the last sun and the lamps, which would dye all of the picture orange. */
const BOARDS: Readonly<Record<DayPhase, string>> = { day: '#bd8a5a', evening: '#a98f7d', night: '#b08a68' };

/** What shines out of the door, as it stands in the wall. */
const doorLight: WindowLamp = {
    ...lightBehindDoor,
    opening: {
        ...lightBehindDoor.opening,
        left: lightBehindDoor.opening.left + CORNER.at[0],
        right: lightBehindDoor.opening.right + CORNER.at[0],
    },
    depth: lightBehindDoor.depth + CORNER.at[2],
    from: [lightBehindDoor.from[0] + CORNER.at[0], lightBehindDoor.from[1], lightBehindDoor.from[2] + CORNER.at[2]],
};

/** The string of the terrace, where it hangs. */
const terraceBulbs: readonly Bulb[] = garlandLight(swagsOf(TERRACE.ground)).map(({ at: [x, y, z], ...bulb }) => {
    const { at, size } = TERRACE.stands;
    return { ...bulb, size, at: [at[0] - x * size, at[1] + y * size, at[2] + z * size] };
});

/** How far to the right of the balcony its bulbs still light what the widest picture shows. */
const LIT_UP_TO = 1000;

/**
 * That above the railing: every other bulb shines for two, or there would be too many; and further than on a terrace, for
 * the beds before it, whose near side has a light of its own.
 */
const balconyBulbs: readonly Bulb[] = [
    { at: [120, 190, 210], power: 0.3, size: 4 },
    ...garlandLight(swagsAbove, BALCONY_LIGHTS)
        .filter(({ at: [x] }, index) => index % 2 === 0 && x < LIT_UP_TO)
        .map(bulb => ({ ...bulb, power: bulb.power * 0.65, size: 3.6 })),
];

const isLit = (place: PlaceInScene | undefined): boolean => place?.light === 'on';

/** The ground a bed takes. */
const underBed = (x: number): Taken[number] => {
    const { at, size } = bedStand(x);
    const [wide, deep] = [(BED_BOX.width / 2) * size, (BED_BOX.deep / 2) * size];
    return [at[0] - wide, at[0] + wide, at[2] - deep, at[2] + deep];
};

/**
 * The scene of the garden.
 *
 * @param scene - What is to be seen.
 * @param scene.building - The Bauform: a flat has a balcony.
 * @param scene.outside - What it is like outside.
 * @param scene.places - The places that have a room.
 * @param scene.beds - The beds.
 * @param scene.mowers - The mowers.
 * @param scene.barrels - The Regentonnen.
 * @returns The scene.
 */
export function gardenScene({ building, outside, places, beds, mowers, barrels }: BedsScene): Scene {
    const { season, snow, phase } = outside;
    const colors = colorsOf(outside);
    const { frame, wood, base, roof, groundFar, groundNear, hillFar, hillNear, trunk } = colors;
    const { leaf, leafDark, leafLight } = colors;
    const glass = glassOf(outside);
    const rests = season === 'winter';
    const lawn = { groundFar, groundNear, rests, ...(rests || snow ? {} : { mown: true as const }) };
    const isFlat = building === 'flat';
    const there = new Map(places.map(place => [place.id, place]));
    const [terrace, garden, balcony] = ['terrace', 'garden', 'balcony'].map(id => there.get(id));
    const atDoor = isFlat ? balcony : terrace;
    const lamps: Lamp[] = [
        ...(isLit(atDoor) ? [doorLight] : []),
        ...(isLit(garden) ? pathLight(PATH.feet, PATH.size) : []),
        ...(isLit(terrace) ? terraceBulbs : []),
        ...(isLit(balcony) ? balconyBulbs : []),
    ];
    const grounds = groundPart(
        GARDEN_EYE,
        GROUNDS,
        snow,
        { ...lawn, hillFar, hillNear },
        snow && terrace ? [TERRACE_FLOOR, [DECK.left, DECK.right, DECK.back, DECK.front]] : [],
    );
    const onLand: readonly Part[] = isFlat
        ? [
              { ...placed(grounds, { at: [0, -BELOW, 0], size: 1 }) },
              firsBehindPart(BELOW, { trunk, snow }),
              balconyFloorPart(snow, BOARDS[phase]),
              railingPart(snow, { frame }),
              ...(balcony?.light
                  ? [balconyHooksPart({ frame }), garlandPart(swagsAbove, isLit(balcony), BALCONY_LIGHTS)]
                  : []),
          ]
        : [
              grounds,
              firsBehindPart(0, { trunk, snow }),
              gardenTreesPart({
                  trunk,
                  snow,
                  ...(rests ? {} : { leaves: [leafDark, leaf, leafLight] }),
                  ...(season === 'spring' ? { blossoms: true } : {}),
              }),
              ...(snow
                  ? []
                  : [
                        lawnPart(GROUNDS, lawn, [
                            ...underStones,
                            ...(terrace
                                ? [TERRACE_FLOOR, [DECK.left, DECK.right, DECK.back, DECK.front] as const]
                                : []),
                            ...beds.map(({ x }) => underBed(x)),
                        ]),
                        steppingStonesPart(),
                    ]),
              placed(shedPart(snow), standAt(SHED.at)),
              placed(roofBehindPart(snow, { roof, wood }), CORNER),
              ...(terrace
                  ? [
                        deckPart(DECK, snow),
                        mirrored(placed(terracePart(TERRACE.ground, season, snow), TERRACE.stands)),
                        ...(terrace.light
                            ? [
                                  mirrored(
                                      placed(garlandPart(swagsOf(TERRACE.ground), isLit(terrace), 1), TERRACE.stands),
                                  ),
                              ]
                            : []),
                    ]
                  : []),
              ...(garden?.light ? [pathLightsPart(PATH.feet, isLit(garden), snow, PATH.size)] : []),
          ];
    const mowing = mowers.find(({ look }) => look === 'mowing');
    return {
        eye: GARDEN_EYE,
        light: lightOf(outside),
        lamps,
        parts: [
            ...onLand,
            placed(wallsBehindPart(isFlat, { wood, base }), CORNER),
            placed(doorBehindPart(atDoor?.window ?? 'closed', isLit(atDoor), glass, { frame }, snow), CORNER),
            ...beds.flatMap(({ x, plant, dry, sprinkler }): Part[] => {
                const { width, deep, high } = BED_BOX;
                const stands = bedStand(x);
                return [
                    placed(
                        raisedBedPart(
                            { at: [0, 0], width, deep, high },
                            { season, snow, plant, dry: !!dry, grown: GROWN },
                        ),
                        stands,
                    ),
                    ...(sprinkler
                        ? [
                              placed(
                                  sprinklerPart({ at: [0, BED_SPRINKLER.before], head: BED_SPRINKLER.head }, false),
                                  stands,
                              ),
                          ]
                        : []),
                ];
            }),
            ...barrels.map(({ at, level }) => placed(barrelPart(level, snow, BRIGHT[phase]), standAt(at))),
            ...mowers.flatMap(({ look, at, station }): Part[] => [
                placed(stationPart([0, 0], snow), mowerStand(station)),
                ...(look === 'mowing' ? [] : [placed(mowerPart([0, 0], look, snow), mowerStand(at))]),
            ]),
        ],
        ...(mowing
            ? {
                  apart: {
                      parts: [placed(drivingMowerPart([0, 0], DRIVING_APART, leafLight, snow), mowerStand(mowing.at))],
                      cutout: drivingSheet(mowerWay(mowing.at, 0)),
                  },
              }
            : {}),
    };
}
