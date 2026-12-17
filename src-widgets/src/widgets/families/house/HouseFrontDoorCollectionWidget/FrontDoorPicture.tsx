/**
 * The drawn front door from near: its lock, the window beside it, the lamp on the wall, and what it is like outside.
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/FrontDoorPicture
 * @remarks
 * Fills the positioned element around it: the door as large as it fits, the wall and the ground to every edge. The
 * window beside the door is bright as long as a lamp burns anywhere in the house; the lamp on the wall is lit for who
 * may go, in the dark. Nothing in it is tapped: the door has its button below, in words.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import BesideDoor from '@/widgets/families/house/shared/drawing/BesideDoor';
import { IN_THE_DARK, ink } from '@/widgets/families/house/shared/drawing/dayPhase';
import FrontDoor from '@/widgets/families/house/shared/drawing/FrontDoor';
import Outdoors from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import Wall from '@/widgets/families/house/shared/drawing/Wall';
import type { House } from '@/widgets/families/house/shared/House';
import { outsideText } from '@/widgets/families/house/shared/outsideTexts';
import { doorSituation, type DoorSituation } from '@/widgets/families/house/shared/roomSituations';
import { doorText } from '@/widgets/families/house/shared/roomTexts';

/** Every layer at the same scale: the door with its window and its lamp is always seen, its sill near the lower edge. */
const LAYER = {
    viewBox: '-128 -190 236 234',
    preserveAspectRatio: 'xMidYMax meet',
    style: { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' },
} as const;

/** The window beside the door: how high and wide its glass is. */
const GLASS = { width: 34, height: 114 } as const;

/** The window beside the door; a light in the house shines through it. */
function SideWindow({ lit }: { lit: boolean }): ReactElement {
    const paint = usePaint();
    const opacity = lit ? 1 : 0;
    return (
        <g transform="translate(-104 -150)">
            <ellipse
                className="house-fade"
                cx={17}
                cy={57}
                rx={52}
                ry={92}
                fill={paint('glow')}
                opacity={opacity}
            />
            <rect
                x={-5}
                y={-5}
                width={GLASS.width + 10}
                height={GLASS.height + 10}
                rx={2}
                fill={ink('frame')}
            />
            <rect
                {...GLASS}
                fill={ink('glass')}
            />
            <rect
                {...GLASS}
                className="house-fade"
                fill={paint('lit')}
                opacity={opacity}
            />
            <path
                d="M17 0v114M0 38h34"
                stroke={ink('frame')}
                strokeWidth={3}
            />
        </g>
    );
}

/** The lamp on the wall, and what it throws on the ground and the wall once it is dark. */
function WallLamp({ lit }: { lit: boolean }): ReactElement {
    const paint = usePaint();
    const style = { opacity: lit ? IN_THE_DARK : 0 };
    return (
        <>
            <path
                className="house-fade"
                d="M-60 14h150l70 60H-110z"
                fill={paint('spill')}
                style={style}
            />
            <g transform="translate(62 -118)">
                <circle
                    className="house-fade"
                    r={62}
                    fill={paint('glow')}
                    style={style}
                />
                <path
                    d="M-2-26h4v8h-4zM-11-18h22l-3 30h-16z"
                    fill="#1d2b45"
                />
                <path
                    d="M-7-14h14l-2 22h-10z"
                    fill="#5d7391"
                />
                <path
                    className="house-fade"
                    d="M-7-14h14l-2 22h-10z"
                    fill="#ffe2a6"
                    style={style}
                />
            </g>
        </>
    );
}

/** What the picture shows of the house. */
interface Shown {
    /** What its locks say; none without a lock. */
    readonly door: DoorSituation | undefined;
    /** Whether a lamp burns in the house. */
    readonly light: boolean;
    /** Whether the lamp on the wall shows the way out. */
    readonly lamp: boolean;
}

/** What is known of the house, as the picture shows it: nothing of a house without a list or without a connection. */
function shownOf(house: House): Shown {
    if (house.kind !== 'list') {
        return { door: undefined, light: false, lamp: false };
    }
    const { situation } = house;
    const { current, counts, calm, smoke } = situation;
    return { door: doorSituation(situation), light: current && counts.light.open > 0, lamp: calm || smoke.length > 0 };
}

/** The door in its wall, with what it says. */
function Entry({ door, light, lamp }: Shown): ReactElement {
    const said = [door ? doorText(door) : '', outsideText(useDrawnOutside())].filter(Boolean).join('. ');
    return (
        <>
            <Wall
                color="wall"
                board={22}
                light={0.14}
                shadow={0.26}
                layer={LAYER}
            />
            <svg
                {...(said ? { role: 'img', 'aria-label': said } : { 'aria-hidden': true })}
                data-house-entry={door ?? ''}
                data-lit={light}
                data-lamp={lamp}
                {...LAYER}
            >
                <path
                    d="M-900 12Q-300 2 0 13T900 12V500H-900z"
                    fill={ink('groundFar')}
                />
                <path
                    d="M-46 18h92l52 80H-98z"
                    fill={ink('base')}
                />
                <SideWindow lit={light} />
                <WallLamp lit={lamp} />
                <FrontDoor
                    height={150}
                    unlocked={door === 'unlocked'}
                />
                <BesideDoor
                    x={60}
                    y={20}
                    size={1.45}
                />
            </svg>
        </>
    );
}

/**
 * The picture of the front door.
 *
 * @param props - Component props.
 * @param props.house - The house.
 * @returns The picture.
 */
export default function FrontDoorPicture({ house }: { house: House }): ReactElement {
    const { socket } = useContext(CollectionContext);
    const current = house.kind === 'list' && house.situation.current;
    return (
        <Outdoors
            connection={socket}
            sky={false}
        >
            <Box sx={{ position: 'absolute', inset: 0, filter: current ? 'none' : 'grayscale(0.9)' }}>
                <Entry {...shownOf(house)} />
            </Box>
        </Outdoors>
    );
}
