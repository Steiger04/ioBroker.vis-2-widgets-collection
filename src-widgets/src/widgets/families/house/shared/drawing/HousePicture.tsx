/**
 * The drawn house (ADR-0147): the Bauform of the device list with its rooms at their places, as the devices report.
 *
 * @module widgets/families/house/shared/drawing/HousePicture
 * @remarks
 * Fills the positioned element around it: the house as large as its view fits, standing on the lower edge, the
 * garden and the sky to every edge. Names are shortened to their slot and never smaller than a text may be; read
 * aloud they are whole (`roomTexts`). Smoke and a highlight keep the names of their rooms only. A place without a room stays dark and says nothing. Where two rooms name the
 * same place the first has it.
 *
 * A report redraws only the room it is about: every room, the garden and the walls are drawn for themselves.
 */
import { Box } from '@mui/material';
import { memo, useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import type { DeviceList, HouseRoom } from '../deviceList';
import type { HouseSituation } from '../houseSituation';
import { doorSituation, roomSituations } from '../roomSituations';
import { doorText, roomText } from '../roomTexts';
import { BeforeWindows, Building } from './Building';
import FrontDoor, { Entrance } from './FrontDoor';
import GarageGate from './GarageGate';
import { Garden } from './Garden';
import Outdoors from './Outdoors';
import { usePaint } from './paints';
import { path } from './pathText';
import { BUILDING_PLANS, type BuildingPlan, type LabelSlot, type Place, type Spill } from './places';
import RoomWindow, { type RoomLook } from './RoomWindow';

/** What stands out in the picture. */
export interface Highlight {
    /** The ids of the rooms. */
    readonly rooms: ReadonlySet<string>;
    readonly door: boolean;
}

/** The colours of a name by what it is: they hold their contrast on every colour of the drawing. */
export const LABEL_COLORS = {
    quiet: { background: 'rgba(10, 22, 46, 0.68)', color: '#ffffff' },
    marked: { background: '#ffffff', color: '#14181e' },
    alarm: { background: '#b3261e', color: '#ffffff' },
} as const;

/** The least size of a text (px). */
const LEAST_TEXT = 11;

/** The size of a name in units of the drawing. */
const LABEL_TEXT = 17;

/** The least unit (px) at which the names of all rooms stand: below, a name is little more than its first letter. */
const LEAST_UNIT_WITH_NAMES = 0.42;

/** What the name of the door may take where it stands alone. */
const ALONE = 260;

/** A measure of the drawing on the page; the stage names its unit. */
const units = (count: number): string => `calc(var(--house-unit) * ${count})`;

/**
 * The stage: the view of a Bauform as large as it fits. Its unit comes from the box around it by container units, so
 * no size is measured.
 */
const stageSx = ({ view: { width, height } }: BuildingPlan): object => ({
    '--house-unit': `calc(min(100cqw, 100cqh * ${width / height}) / ${width})`,
    position: 'absolute',
    bottom: 0,
    left: '50%',
    width: units(width),
    height: units(height),
    transform: 'translateX(-50%)',
    '& > svg': { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible' },
    '& .house-label': {
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        gap: '0.35em',
        boxSizing: 'border-box',
        transform: 'translateX(-50%)',
        px: '0.6em',
        borderRadius: 999,
        fontSize: `max(${LEAST_TEXT}px, ${units(LABEL_TEXT)})`,
        fontWeight: 500,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        '& > span': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
    },
    [`@container (max-width: ${width * LEAST_UNIT_WITH_NAMES}px) or (max-height: ${height * LEAST_UNIT_WITH_NAMES}px)`]:
        {
            '& [data-house-label="quiet"]': { display: 'none' },
        },
});

/** Props of {@link Label}. */
interface LabelProps {
    readonly name: string;
    readonly slot: LabelSlot;
    readonly plan: BuildingPlan;
    readonly tone: keyof typeof LABEL_COLORS;
    /** Whether something of it is not readable. */
    readonly unsure: boolean;
}

/** A name in the picture. */
const Label = memo(function Label({ name, slot, plan: { view }, tone, unsure }: LabelProps): ReactElement {
    return (
        <div
            aria-hidden
            className="house-label"
            data-house-label={tone}
            style={{
                left: `${((slot.x - view.x) / view.width) * 100}%`,
                top: `${((slot.y - view.y) / view.height) * 100}%`,
                maxWidth: `${(slot.width / view.width) * 100}%`,
                fontWeight: tone === 'quiet' ? undefined : 600,
                zIndex: tone === 'quiet' ? undefined : 1,
                ...LABEL_COLORS[tone],
            }}
        >
            <span>{name}</span>
            {unsure ? <b>?</b> : null}
        </div>
    );
});

/** The light a room throws on the ground. */
const SpilledLight = memo(function SpilledLight({ spill, lit }: { spill: Spill; lit: boolean }): ReactElement {
    const paint = usePaint();
    const { x, y, width, length, opacity } = spill;
    const spread = width * 0.34 + 10;
    return (
        <path
            className="house-fade"
            d={path`M${x} ${y}h${width}l${spread} ${length}H${x - spread}z`}
            fill={paint('spill')}
            opacity={lit ? opacity : 0}
        />
    );
});

/** Props of {@link RoomInPlace}. */
interface RoomInPlaceProps extends RoomLook {
    readonly place: Place;
    readonly plan: BuildingPlan;
    /** The room as it is read aloud; none for a place without one. */
    readonly says?: string;
}

/** A place with what its room shows. */
const RoomInPlace = memo(function RoomInPlace({ place, plan, says, ...look }: RoomInPlaceProps): ReactElement {
    const { opening } = place;
    const at = opening === 'gate' ? plan.garage : opening;
    return (
        <g
            {...(says ? { role: 'img', 'aria-label': says } : { 'aria-hidden': true })}
            data-house-place={place.id}
            transform={at && `translate(${at.x} ${at.y})`}
        >
            {opening !== 'gate' ? (
                <RoomWindow
                    shape={opening}
                    {...look}
                />
            ) : plan.garage ? (
                <GarageGate
                    garage={plan.garage}
                    {...look}
                />
            ) : null}
        </g>
    );
});

/** Props of {@link DoorInPlace}. */
interface DoorInPlaceProps {
    readonly plan: BuildingPlan;
    readonly unlocked: boolean;
    /** The door as it is read aloud; none without a lock. */
    readonly says?: string;
}

/** The front door. */
const DoorInPlace = memo(function DoorInPlace({ plan: { door }, unlocked, says }: DoorInPlaceProps): ReactElement {
    return (
        <g
            {...(says ? { role: 'img', 'aria-label': says } : { 'aria-hidden': true })}
            data-house-door=""
            transform={`translate(${door.x} ${door.y})`}
        >
            {door.height === 'entrance' ? (
                <Entrance unlocked={unlocked} />
            ) : (
                <FrontDoor
                    height={door.height}
                    unlocked={unlocked}
                />
            )}
        </g>
    );
});

/**
 * The rooms by their place.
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
    for (const room of rooms) {
        const place = room.places[building];
        if (place && !taken.has(place)) {
            taken.set(place, room);
        }
    }
    return taken;
}

/** Props of {@link HousePicture}. */
export interface HousePictureProps {
    readonly list: Pick<DeviceList, 'rooms' | 'building'>;
    /** The Lage des Hauses; none while there is no device. */
    readonly situation?: HouseSituation;
    /** What stands out; the other names give way. */
    readonly highlight?: Highlight;
}

/**
 * The drawn house.
 *
 * @param props - Component props, see {@link HousePictureProps}.
 * @param props.list - The Bauform and the rooms.
 * @param props.situation - The Lage des Hauses.
 * @param props.highlight - What stands out.
 * @returns The picture.
 */
export default function HousePicture({ list, situation, highlight }: HousePictureProps): ReactElement {
    const { socket } = useContext(CollectionContext);
    const { building } = list;
    const plan = BUILDING_PLANS[building];
    const taken = useMemo(() => roomsByPlace(list), [list]);
    const states = useMemo(() => situation && roomSituations(situation), [situation]);
    const door = situation && doorSituation(situation);

    const rooms = plan.places.map(place => {
        const room = taken.get(place.id);
        return { place, room, state: room && states?.get(room.id) };
    });
    const doorMarked = !!highlight?.door;
    // While something stands out, the other names give way.
    const quiet = !highlight && !situation?.smoke.length;
    return (
        <Outdoors connection={socket}>
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    containerType: 'size',
                    // What it shows is not of now.
                    filter: situation?.current === false ? 'grayscale(0.9)' : 'none',
                }}
            >
                <Box sx={stageSx(plan)}>
                    <svg
                        role="group"
                        aria-label={translate('house_bild')}
                        viewBox={`${plan.view.x} ${plan.view.y} ${plan.view.width} ${plan.view.height}`}
                    >
                        <Garden form={building} />
                        {rooms.map(({ place, state }) =>
                            place.spill ? (
                                <SpilledLight
                                    key={place.id}
                                    spill={place.spill}
                                    lit={state?.light === 'on' && state.smoke !== 'smoke'}
                                />
                            ) : null,
                        )}
                        <Building
                            form={building}
                            beside={plan.garage}
                        />
                        <DoorInPlace
                            plan={plan}
                            unlocked={door === 'unlocked'}
                            says={door && doorText(door)}
                        />
                        {rooms.map(({ place, room, state }) => (
                            <RoomInPlace
                                key={place.id}
                                place={place}
                                plan={plan}
                                light={state?.light}
                                window={state?.window}
                                smoke={state?.smoke}
                                says={room && roomText(room.name, state)}
                            />
                        ))}
                        <BeforeWindows form={building} />
                    </svg>
                    {rooms.map(({ place, room, state }) => {
                        const alarm = state?.smoke === 'smoke';
                        const marked = !!room && !!highlight?.rooms.has(room.id);
                        return room && (alarm || marked || quiet) ? (
                            <Label
                                key={place.id}
                                name={room.name}
                                slot={place.label}
                                plan={plan}
                                tone={alarm ? 'alarm' : marked ? 'marked' : 'quiet'}
                                unsure={!!state?.unreadable}
                            />
                        ) : null;
                    })}
                    {doorMarked || (door === 'unreadable' && quiet) ? (
                        <Label
                            name={translate('house_haustuer')}
                            slot={doorMarked ? { ...plan.doorLabel, width: ALONE } : plan.doorLabel}
                            plan={plan}
                            tone={doorMarked ? 'marked' : 'quiet'}
                            unsure={door === 'unreadable'}
                        />
                    ) : null}
                </Box>
            </Box>
        </Outdoors>
    );
}
