/**
 * Where the beds of the widget „Garten“ stand: the garden behind the drawn house, or the balcony of a flat.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenScenes
 * @remarks
 * The same house as in the widget „Haus“, seen from behind: its wall at the left, the place before it at 0. Here is what
 * stands there whatever the devices say, and the lights of the rooms outside, each with the area that takes a tap. A
 * place without a room is not there: no terrace, no lights along the path.
 *
 * Drawn to every edge of any box; {@link GARDEN_VIEW} is the part that is always seen.
 */
import { memo, type ComponentType, type ReactElement } from 'react';

import type { Building } from '@/widgets/families/house/shared/deviceList';
import { ink, tinted } from '@/widgets/families/house/shared/drawing/dayPhase';
import Fir from '@/widgets/families/house/shared/drawing/Fir';
import { hills, Tree } from '@/widgets/families/house/shared/drawing/Garden';
import HouseWall from '@/widgets/families/house/shared/drawing/HouseWall';
import LyingSnow from '@/widgets/families/house/shared/drawing/LyingSnow';
import {
    DoorLeaf,
    Garland,
    isLit,
    OutdoorSmoke,
    PathLights,
    type Bulb,
    type OutdoorLook,
} from '@/widgets/families/house/shared/drawing/outdoorParts';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { path, spot } from '@/widgets/families/house/shared/drawing/pathText';
import type { Rect } from '@/widgets/families/house/shared/drawing/places';
import Terrace from '@/widgets/families/house/shared/drawing/Terrace';

/** The whole picture, and the part of it a narrow one keeps: the beds with the lights before them. */
export const GARDEN_VIEW: Rect = { x: -460, y: -300, width: 880, height: 400 };
export const NARROW_GARDEN_VIEW: Rect = { x: -262, y: -252, width: 650, height: 352 };

/** The floor before the house, and the corner of the house. */
const FLOOR = { x: -340, y: -50 } as const;

/** How high the wall reaches above the floor, up to the eaves. */
const WALL = 246;

/** The edge of the land, far outside every picture. */
const EDGE = 2400;

/** The firs behind the garden: where each stands and how high it is. */
const FIRS = [
    [-262, -96, 150],
    [-196, -96, 190],
    [-118, -98, 140],
    [-40, -99, 170],
    [30, -99, 120],
    [196, -98, 170],
    [262, -97, 205],
    [400, -96, 180],
    [520, -95, 220],
    [600, -95, 160],
    [690, -94, 210],
    [800, -94, 180],
    [-330, -96, 180],
    [920, -94, 220],
    [1040, -94, 190],
] as const;

/** The stripes of the mown lawn, from where to where each reaches. */
const STRIPES = [
    [-220, -170],
    [-120, -70],
    [-20, 30],
    [80, 130],
    [180, 230],
    [280, 330],
    [380, 430],
]
    .map(([from, to]) => path`M${from * 0.8 + 20} -96L${from * 1.9 - 30} 110H${to * 1.9 - 30}L${to * 0.8 + 20} -96z`)
    .join('');

/** The stepping stones from the terrace into the garden. */
const STONES = [
    [-300, -12, 26, 6],
    [-262, 6, 27, 6.5],
    [-282, 28, 30, 7.5],
    [-262, 52, 32, 8.5],
    [-290, 80, 36, 10],
]
    .map(([x, y, rx, ry]) => spot(x, y, rx, ry))
    .join('');

/** Hills and firs. */
const Horizon = (): ReactElement => (
    <>
        <path
            d={hills(-150, 22, 420, 0)}
            fill={ink('hillFar')}
        />
        <path
            d={hills(-122, 14, 560, 0)}
            fill={ink('hillNear')}
        />
        {FIRS.map(([x, y, h]) => (
            <Fir
                key={x}
                {...{ x, y, h }}
            />
        ))}
    </>
);

/** The panes of the door. */
const PANES = 'M-447 -191h39v131h-39zM-404 -191h39v131h-39z';

/** The house: its wall with the door to the place before it. A flat has more of it above, any other house its eaves. */
function House({ eaves = false }: { eaves?: boolean }): ReactElement {
    return (
        <>
            <g transform={`translate(${FLOOR.x} ${FLOOR.y})`}>
                <HouseWall height={eaves ? WALL : undefined} />
            </g>
            {eaves ? (
                <>
                    <path
                        d="M-314 -290L-330 -304-900 -600H-2400V-284H-322z"
                        fill={ink('roof')}
                    />
                    <LyingSnow d="M-312 -290L-330 -310-900 -608H-2400v22H-904L-336 -296z" />
                </>
            ) : null}
            <path
                d="M-452 -196h92v138h-92z"
                fill={ink('frame')}
            />
            <path
                d={PANES}
                fill={ink('glass')}
            />
            <path
                d="M-447 -120L-408 -168v20L-447 -98zM-404 -120L-365 -168v20L-404 -98z"
                fill={ink('shine')}
                opacity={0.7}
            />
        </>
    );
}

/** The shed at the end of the garden, from the left end of its foot. */
const Shed = (): ReactElement => (
    <g transform="translate(258 -72)">
        <path
            d="M0 0V-86H104V0z"
            fill={tinted('#8f6a4c')}
        />
        <path
            d={Array.from({ length: 8 }, (_, index) => `M${12 + index * 12} 0V-86`).join('')}
            stroke={tinted('#75543a')}
            strokeWidth={1.4}
        />
        <path
            d="M31 0V-62H73V0z"
            fill={tinted('#5d7a67')}
        />
        <path
            d="M36-57H68V-40H36z"
            fill={tinted('#3b5446')}
        />
        <path
            d={spot(66.5, -28, 2.2)}
            fill={tinted('#e9e2d4')}
        />
        <path
            d="M-10-83L52-120 114-83z"
            fill={tinted('#4b5563')}
        />
        <path
            d="M0-83L52-111 104-83z"
            fill={tinted('#8f6a4c')}
        />
        <LyingSnow d="M-12-84L52-128 116-84l-6 3L52-116-6-81z" />
    </g>
);

/** The garden behind the house. */
const BehindHouse = memo(function BehindHouse(): ReactElement {
    const paint = usePaint();
    const { season, snow } = useDrawnOutside();
    return (
        <g data-garden-ground="garden">
            <Horizon />
            <Tree
                x={118}
                y={-94}
                h={205}
            />
            <path
                // No further down than needed: the light of the ground lies at its far edge.
                d={`M${-EDGE} -92Q-700-112 0-100T${EDGE} -92V330H${-EDGE}z`}
                fill={paint('ground')}
            />
            {season === 'winter' || snow ? null : (
                <path
                    d={STRIPES}
                    fill="#ffffff"
                    opacity={0.075}
                />
            )}
            <Tree
                x={470}
                y={-58}
                h={290}
            />
            <Shed />
            <House eaves />
            {snow ? null : (
                <path
                    d={STONES}
                    fill={tinted('#d8d2c4')}
                />
            )}
        </g>
    );
});

/** The railing of the balcony: its top, its bottom, and how far its bars are apart. */
const RAILING = { top: -142, bottom: -64, bar: 22, end: 1600 } as const;

/** The balcony of a flat. */
const OnBalcony = memo(function OnBalcony(): ReactElement {
    const { top, bottom, bar, end } = RAILING;
    const bars = Array.from({ length: (end - FLOOR.x) / bar }, (_, index) => FLOOR.x + 14 + index * bar);
    return (
        <g data-garden-ground="balcony">
            <Horizon />
            <path
                d={`M${-EDGE} -92H${EDGE}V0H${-EDGE}z`}
                fill={ink('groundNear')}
            />
            <path
                d={bars.map(x => path`M${x} ${top}V${bottom}`).join('')}
                stroke={ink('frame')}
                strokeWidth={4}
            />
            <path
                d={`M${FLOOR.x} ${top - 6}H${end}v9H${FLOOR.x}zM${FLOOR.x} ${bottom - 4}H${end}v7H${FLOOR.x}z`}
                fill={ink('frame')}
            />
            <LyingSnow d={`M${FLOOR.x} ${top - 6}q6-7 20-6H${end}v6z`} />
            <path
                d={`M${-EDGE} -58H${EDGE}V330H${-EDGE}z`}
                fill={tinted('#b58655')}
            />
            <path
                // The boards are wider towards the viewer.
                d={[-46, -30, -8, 22, 62, 114, 180, 260].map(y => `M${-EDGE} ${y}H${EDGE}`).join('')}
                stroke={tinted('#94693f')}
                strokeWidth={2}
            />
            {/* Thinner than what lies on the beds, which would not stand out from it. */}
            <g opacity={0.82}>
                <LyingSnow d={`M${-EDGE} -58H${EDGE}V330H${-EDGE}z`} />
            </g>
            <House />
        </g>
    );
});

/** A door whose panes are lit by the place before it. */
function LitDoor(look: OutdoorLook): ReactElement {
    const paint = usePaint();
    return (
        <path
            className="house-fade"
            d={PANES}
            fill={paint('lit')}
            opacity={isLit(look) ? 1 : 0}
        />
    );
}

/** The terrace at the wall. */
const TerraceLights = (look: OutdoorLook): ReactElement => (
    <>
        <LitDoor {...look} />
        <g transform={`translate(${FLOOR.x} ${FLOOR.y})`}>
            <Terrace
                width={196}
                height={134}
                {...look}
            />
        </g>
    </>
);

/** Where the lights along the path stand. */
const PATH_FEET = [
    [-214, 74],
    [-28, 74],
    [160, 74],
    [350, 74],
] as const;

/** The lights of the garden, and the smoke there. */
const GardenLights = ({ hasLamp, ...look }: OutdoorLook): ReactElement => (
    <>
        {hasLamp ? (
            <PathLights
                feet={PATH_FEET}
                lit={isLit(look)}
            />
        ) : null}
        {look.smoke === 'smoke' ? (
            <OutdoorSmoke
                x={70}
                y={0}
                rx={240}
                ry={110}
            />
        ) : null}
    </>
);

/** The string of lights above the railing, from the wall to a post and on out of the picture. */
const STRING = { y: -222, swag: 236, sag: 26, bulbs: 8, swags: 8 } as const;
const HOOKS = Array.from({ length: STRING.swags }, (_, index) => FLOOR.x + index * STRING.swag);
const CORD = HOOKS.map(x => path`M${x} ${STRING.y}q${STRING.swag / 2} ${2 * STRING.sag} ${STRING.swag} 0`).join('');
const BULBS = HOOKS.flatMap(x =>
    Array.from({ length: STRING.bulbs }, (_, index): Bulb => {
        const share = (index + 0.5) / STRING.bulbs;
        return [x + share * STRING.swag, STRING.y + 4 + 4 * STRING.sag * share * (1 - share)];
    }),
);

/** The light of the balcony, its door and its smoke. */
function BalconyLights({ hasLamp, ...look }: OutdoorLook): ReactElement {
    const paint = usePaint();
    const lit = isLit(look);
    return (
        <>
            <LitDoor
                hasLamp={hasLamp}
                {...look}
            />
            {hasLamp ? (
                <>
                    <path
                        d={HOOKS.slice(1)
                            .map(x => path`M${x} ${STRING.y - 4}V${RAILING.top}`)
                            .join('')}
                        stroke={ink('frame')}
                        strokeWidth={4}
                        strokeLinecap="round"
                    />
                    <ellipse
                        className="house-fade"
                        cx={10}
                        cy={-150}
                        rx={420}
                        ry={110}
                        fill={paint('glow')}
                        opacity={lit ? 0.8 : 0}
                    />
                    <Garland
                        cord={CORD}
                        bulbs={BULBS}
                        size={3.4}
                        lit={lit}
                    />
                </>
            ) : null}
            {look.smoke === 'smoke' ? (
                <OutdoorSmoke
                    x={0}
                    y={-90}
                    rx={300}
                    ry={110}
                />
            ) : null}
            <DoorLeaf
                window={look.window}
                x={-360}
                y={-56}
                width={36}
                height={138}
            />
        </>
    );
}

/** The light of a place outside. */
export interface OutdoorLights {
    /** The area that takes the tap. */
    readonly area: Rect;
    readonly Lights: ComponentType<OutdoorLook>;
    /** Whether it stands before the beds. */
    readonly front?: true;
}

/** Where the beds stand. */
export interface GardenScene {
    readonly Ground: ComponentType;
    /** The lights by their place. */
    readonly lights: Readonly<Record<string, OutdoorLights>>;
}

const BEHIND_HOUSE: GardenScene = {
    Ground: BehindHouse,
    lights: {
        terrace: { area: { x: -356, y: -206, width: 236, height: 180 }, Lights: TerraceLights },
        garden: { area: { x: -256, y: 24, width: 52, height: 64 }, Lights: GardenLights, front: true },
    },
};

/** The scene by the Bauform. */
export const GARDEN_SCENES: Readonly<Record<Building, GardenScene>> = {
    house: BEHIND_HOUSE,
    bungalow: BEHIND_HOUSE,
    flat: {
        Ground: OnBalcony,
        lights: { balcony: { area: { x: -340, y: -236, width: 720, height: 74 }, Lights: BalconyLights } },
    },
};
