/**
 * The drawn house (ADR-0147): the Bauform of the device list with its rooms at their places, as the devices report.
 *
 * @module widgets/families/house/shared/drawing/HousePicture
 * @remarks
 * Fills the positioned element around it: the house as large as its view fits, standing on the lower edge, the
 * garden and the sky to every edge. Names are shortened to their slot and never smaller than a text may be; read
 * aloud they are whole (`roomTexts`). Smoke and a highlight keep the names of their rooms only. A place without a room
 * stays dark and says nothing. Where two rooms name the same place the first has it.
 *
 * What the house around it can operate is tapped here (`HouseOperation`): a room switches its light, the front door locks
 * or, where that is allowed, asks whether to unlock. In a preview a tap chooses the room instead, and while a room is
 * given its place the free ones say so and take it.
 *
 * The small one stands low under the night, whatever the hour, without names: the sky above it is free for what its
 * widget hangs there.
 *
 * A report redraws only the room it is about: every room, the garden and the walls are drawn for themselves.
 */
import { Box } from '@mui/material';
import { memo, useCallback, useContext, useEffect, useMemo, useRef, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import type { Deed } from '../houseActions';
import { useHouseOperation, type HouseAction } from '../HouseOperation';
import type { HouseSituation } from '../houseSituation';
import { deedText } from '../operationTexts';
import { doorSituation, roomSituations } from '../roomSituations';
import { outsideText } from '../outsideTexts';
import { doorText, roomText } from '../roomTexts';
import { BeforeWindows, Building } from './Building';
import FrontDoor, { Entrance } from './FrontDoor';
import GarageGate from './GarageGate';
import { Garden } from './Garden';
import Outdoors from './Outdoors';
import { useDrawnOutside, type Outside } from './outside';
import { usePaint } from './paints';
import { path } from './pathText';
import {
    BUILDING_PLANS,
    doorAreaOf,
    LEAST_UNIT_WITH_NAMES,
    needsItsName,
    roomsByPlace,
    tapAreaOf,
    type BuildingPlan,
    type LabelSlot,
    type Place,
    type Rect,
    type Spill,
} from './places';
import RoomWindow, { type RoomLook } from './RoomWindow';
import TapTarget, { TAP_FOCUS_SX, type Tap } from './TapTarget';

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

/** What a name may take where it stands alone. */
const ALONE = 260;

/** The slot of a name that stands alone: as wide as the picture leaves it. */
const aloneIn = ({ view }: BuildingPlan, slot: LabelSlot): LabelSlot => {
    const left = slot.x - view.x;
    return { ...slot, width: Math.max(slot.width, Math.min(ALONE, 2 * left, 2 * (view.width - left))) };
};

/** The sky around a small house: to each side, and above it. */
const FREE_SKY = { side: 150, above: 520 } as const;

/** The plans of the small house: the same buildings with more sky around them. */
const SMALL_PLANS = Object.fromEntries(
    Object.entries(BUILDING_PLANS).map(([form, plan]) => {
        const { x, y, width, height } = plan.view;
        const { side, above } = FREE_SKY;
        return [
            form,
            { ...plan, view: { x: x - side, y: y - above, width: width + 2 * side, height: height + above } },
        ];
    }),
) as unknown as typeof BUILDING_PLANS;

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
    '& > svg': {
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
        pointerEvents: 'auto',
    },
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
        '&[data-house-tap]': { pointerEvents: 'auto', cursor: 'pointer' },
        '& > span': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
    },
    ...TAP_FOCUS_SX,
    [`@container (max-width: ${width * LEAST_UNIT_WITH_NAMES}px) or (max-height: ${height * LEAST_UNIT_WITH_NAMES}px)`]:
        {
            '& [data-house-label="quiet"]': { display: 'none' },
            // Nothing for a pointer: the front door is next to it, and no tap meant for the room may reach the lock.
            '& [data-house-narrow]': { pointerEvents: 'none' },
        },
});

/** Props of {@link Stage}. */
interface StageProps {
    readonly plan: BuildingPlan;
    /** Whether what stands on it is of now. */
    readonly current: boolean;
    readonly children: ReactNode;
}

/** The stage in the element around it. Nothing but what stands on it takes a tap. */
const Stage = ({ plan, current, children }: StageProps): ReactElement => (
    <Box
        sx={{
            position: 'absolute',
            inset: 0,
            containerType: 'size',
            pointerEvents: 'none',
            filter: current ? 'none' : 'grayscale(0.9)',
        }}
    >
        <Box sx={stageSx(plan)}>{children}</Box>
    </Box>
);

/** The picture as it is read aloud before its parts: what it is and the weather it shows. */
function pictureText(outside: Outside, small: boolean): string {
    const picture = translate(small ? 'house_bild_nacht' : 'house_bild');
    const weather = outsideText(outside);
    return weather ? `${picture}. ${weather}` : picture;
}

/** The scene under the sky, with what it says. */
function Scene({
    plan: { view },
    small,
    children,
}: {
    plan: BuildingPlan;
    small: boolean;
    children: ReactNode;
}): ReactElement {
    return (
        <svg
            role="group"
            aria-label={pictureText(useDrawnOutside(), small)}
            viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        >
            {children}
        </svg>
    );
}

/** What a part of the picture does when it is tapped, as simple values: a part is drawn anew only when they change. */
interface Tappable {
    /** What a tap does; in a preview `choose` a room or `take` a free place, none where there is nothing to do. */
    readonly does?: Deed | 'choose' | 'take';
    /** Whether it does nothing for the moment. */
    readonly held?: boolean;
}

const tappable = (action: HouseAction | undefined): Tappable =>
    action ? { does: action.does, held: !!action.held } : {};

/** What a free place does while a room is given one. */
const TAKING: Tappable = { does: 'take' };

/** The tap of a part. */
const tapOf = ({ does, held = false }: Tappable, onTap: () => void, hint?: string): Tap | undefined =>
    does && {
        hint: held
            ? undefined
            : does === 'take'
              ? hint
              : does === 'choose'
                ? translate('house_tipp_raum_bearbeiten')
                : deedText(does),
        held,
        onTap,
    };

/** Props of {@link Label}. */
interface LabelProps {
    readonly name: string;
    readonly slot: LabelSlot;
    readonly plan: BuildingPlan;
    readonly tone: keyof typeof LABEL_COLORS;
    /** Whether something of it is not readable. */
    readonly unsure: boolean;
    /** What it names; given to `onTap`. */
    readonly target: string;
    /** Takes a tap on it; none where there is nothing to do. */
    readonly onTap?: (target: string) => void;
}

/** A name in the picture. */
const Label = memo(function Label({
    name,
    slot,
    plan: { view },
    tone,
    unsure,
    target,
    onTap,
}: LabelProps): ReactElement {
    return (
        <div
            aria-hidden
            className="house-label"
            data-house-label={tone}
            {...(onTap ? { 'data-house-tap': '', onClick: () => onTap(target) } : {})}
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
interface RoomInPlaceProps extends RoomLook, Tappable {
    readonly place: Place;
    readonly plan: BuildingPlan;
    /** The room as it is read aloud; none for a place without one, unless it takes one. */
    readonly says?: string;
    /** What a tap on a free place does, in words. */
    readonly hint?: string;
    /** What a tap is about, given to `onTap`: the id of the room, or of a free place. */
    readonly target?: string;
    readonly onTap: (target: string) => void;
}

/** A place with what its room shows. */
const RoomInPlace = memo(function RoomInPlace({
    place,
    plan,
    says,
    hint,
    target,
    does,
    held,
    onTap,
    ...look
}: RoomInPlaceProps): ReactElement | null {
    const { opening } = place;
    const at = opening === 'gate' ? plan.garage : opening;
    const area = tapAreaOf(plan, place);
    return at && area ? (
        <TapTarget
            says={says}
            tap={target === undefined ? undefined : tapOf({ does, held }, () => onTap(target), hint)}
            area={area}
            marks={{
                'data-house-place': place.id,
                ...(needsItsName(area) ? { 'data-house-narrow': '' } : {}),
            }}
        >
            <g transform={`translate(${at.x} ${at.y})`}>
                {opening === 'gate' ? (
                    <GarageGate
                        garage={at}
                        {...look}
                    />
                ) : (
                    <RoomWindow
                        shape={opening}
                        {...look}
                    />
                )}
            </g>
        </TapTarget>
    ) : null;
});

/** Props of {@link DoorInPlace}. */
interface DoorInPlaceProps extends Tappable {
    readonly plan: BuildingPlan;
    readonly unlocked: boolean;
    /** The door as it is read aloud; none without a lock. */
    readonly says?: string;
    readonly onTap: () => void;
}

/** The front door. */
const DoorInPlace = memo(function DoorInPlace({
    plan,
    unlocked,
    says,
    does,
    held,
    onTap,
}: DoorInPlaceProps): ReactElement {
    const { x, y, height } = plan.door;
    return (
        <TapTarget
            says={says}
            tap={tapOf({ does, held }, onTap)}
            area={doorAreaOf(plan)}
            marks={{ 'data-house-door': '' }}
        >
            <g transform={`translate(${x} ${y})`}>
                {height === 'entrance' ? (
                    <Entrance unlocked={unlocked} />
                ) : (
                    <FrontDoor
                        height={height}
                        unlocked={unlocked}
                    />
                )}
            </g>
        </TapTarget>
    );
});

/** Props of {@link HousePicture}. */
export interface HousePictureProps {
    readonly list: Pick<DeviceList, 'rooms' | 'building'>;
    /** The Lage des Hauses; none while there is no device. */
    readonly situation?: HouseSituation;
    /** What stands out; the other names give way. */
    readonly highlight?: Highlight;
    /** Draws the house small at night, and above it what hangs in the sky of this part of the drawing. */
    readonly atNight?: (view: Rect) => ReactNode;
}

/**
 * The drawn house.
 *
 * @param props - Component props, see {@link HousePictureProps}.
 * @param props.list - The Bauform and the rooms.
 * @param props.situation - The Lage des Hauses.
 * @param props.highlight - What stands out.
 * @param props.atNight - Draws it small at night, with this above it.
 * @returns The picture.
 */
export default function HousePicture({ list, situation, highlight, atNight }: HousePictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const { building } = list;
    const small = !!atNight;
    const plan = (small ? SMALL_PLANS : BUILDING_PLANS)[building];
    const taken = useMemo(() => roomsByPlace(list), [list]);
    const states = useMemo(() => situation && roomSituations(situation), [situation]);
    const door = situation && doorSituation(situation);

    const operation = useHouseOperation();
    // The parts are drawn anew only when they change: what they call stays the same.
    const latest = useRef(operation);
    useEffect(() => {
        latest.current = operation;
    }, [operation]);
    const tapRoom = useCallback((id: string) => {
        const { chooseRoom, room } = latest.current;
        if (chooseRoom) {
            chooseRoom(id);
        } else {
            room(id)?.run();
        }
    }, []);
    const takePlace = useCallback((id: string) => latest.current.vacancy?.take(id), []);
    const tapDoor = useCallback(() => latest.current.door?.run(), []);
    const doorTap = tappable(operation.door);

    // Too small to find a place in.
    const vacancy = small ? undefined : operation.vacancy;
    const rooms = plan.places.map(place => {
        const room = taken.get(place.id);
        if (!room && vacancy) {
            return { place, tap: TAKING, free: vacancy };
        }
        const tap: Tappable =
            room && operation.chooseRoom ? { does: 'choose' } : tappable(room && operation.room(room.id));
        return { place, room, tap, state: room && states?.get(room.id) };
    });
    const doorMarked = !!highlight?.door;
    // While something stands out, the other names give way.
    const quiet = !highlight && !situation?.smoke.length;
    const speaks = ({ room, state }: (typeof rooms)[number]): boolean =>
        state?.smoke === 'smoke' || (!!room && !!highlight?.rooms.has(room.id));
    const alone = !doorMarked && rooms.filter(speaks).length === 1;
    const current = situation?.current !== false;
    return (
        <Outdoors
            connection={socket}
            alwaysNight={small}
            front={
                small ? null : (
                    <Stage
                        plan={plan}
                        current={current}
                    >
                        {rooms.map(({ place, room, tap, state, free }) => {
                            if (free) {
                                return (
                                    <Label
                                        key={place.id}
                                        name={free.label}
                                        slot={place.label}
                                        plan={plan}
                                        tone="marked"
                                        unsure={false}
                                        target={place.id}
                                        onTap={takePlace}
                                    />
                                );
                            }
                            const alarm = state?.smoke === 'smoke';
                            const marked = !!room && !!highlight?.rooms.has(room.id);
                            return room && (alarm || marked || quiet) ? (
                                <Label
                                    key={place.id}
                                    name={room.name}
                                    slot={alone ? aloneIn(plan, place.label) : place.label}
                                    plan={plan}
                                    tone={alarm ? 'alarm' : marked ? 'marked' : 'quiet'}
                                    unsure={!!(state?.unreadable || state?.unconfirmed)}
                                    target={room.id}
                                    onTap={tap.does && !tap.held ? tapRoom : undefined}
                                />
                            ) : null;
                        })}
                        {doorMarked || (door === 'unreadable' && quiet) ? (
                            <Label
                                name={translate('house_haustuer')}
                                slot={doorMarked ? aloneIn(plan, plan.doorLabel) : plan.doorLabel}
                                plan={plan}
                                tone={doorMarked ? 'marked' : 'quiet'}
                                unsure={door === 'unreadable'}
                                target=""
                                onTap={doorTap.does && !doorTap.held ? tapDoor : undefined}
                            />
                        ) : null}
                    </Stage>
                )
            }
        >
            <Stage
                plan={plan}
                current={current}
            >
                <Scene
                    plan={plan}
                    small={small}
                >
                    {atNight?.(plan.view)}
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
                        {...doorTap}
                        onTap={tapDoor}
                    />
                    {rooms.map(({ place, room, tap, state, free }) => (
                        <RoomInPlace
                            key={place.id}
                            place={place}
                            plan={plan}
                            light={state?.light}
                            window={state?.window}
                            smoke={state?.smoke}
                            says={free ? free.says(place.id) : room && roomText(room.name, state, lang)}
                            hint={free?.hint}
                            target={free ? place.id : room?.id}
                            {...tap}
                            onTap={free ? takePlace : tapRoom}
                        />
                    ))}
                    <g pointerEvents="none">
                        <BeforeWindows form={building} />
                    </g>
                </Scene>
            </Stage>
        </Outdoors>
    );
}
