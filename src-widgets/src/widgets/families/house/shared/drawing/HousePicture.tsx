/**
 * The picture of the house (ADR-0147): the Bauform of the device list with its rooms at their places, as the devices
 * report, and over it what is read, heard and tapped.
 *
 * @module widgets/families/house/shared/drawing/HousePicture
 * @remarks
 * Fills the positioned element around it. The picture below is only to be seen and can be another one: it is given the
 * Bildbeschreibung (`pictureDescription`) and says where it shows the places (`pictureLayout`); nothing here knows a
 * measure of its own. The drawn one is `DrawnHouse`; the gerechnetes one (`RenderedHouse`) lies over it where there is
 * one, and what is read and tapped goes by the one that is seen.
 *
 * Names are shortened to their slot and never smaller than a text may be; read aloud they are whole (`roomTexts`).
 * Smoke and a highlight keep the names of their rooms only. A place without a room stays dark and says nothing; outside
 * the walls it is not there at all. Where two rooms name the same place the first has it.
 *
 * What lies beside the house makes the picture reach further. Where the names of the rooms would go for it
 * (`houseAlone`) the house stands there alone, and of what is beside it only a name that has to be read stays, above the
 * house.
 *
 * What the house around it can operate is tapped here (`HouseOperation`): a room switches its light, the front door locks
 * or, where that is allowed, asks whether to unlock. In a preview a tap chooses the room instead, and while a room is
 * given its place the free ones say so and take it.
 *
 * The small one stands low under the night, whatever the hour, without names: the sky above it is free for what its
 * widget hangs there.
 *
 * The garden devices of the room at the place of the garden are only shown: what a tap there does is the light's.
 */
import { Box } from '@mui/material';
import {
    memo,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactElement,
    type ReactNode,
} from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import { useHouseOperation } from '../HouseOperation';
import type { HouseSituation } from '../houseSituation';
import { outsideText } from '../outsideTexts';
import { renderedHouseLayout } from '../rendering/houseInSpace';
import type { HouseScene } from '../rendering/renderable';
import RenderedHouse from '../rendering/RenderedHouse';
import SmokeOver from '../rendering/SmokeOver';
import { doorSituation } from '../roomSituations';
import { doorText, roomText } from '../roomTexts';
import DrawingStage, { filterOf } from './DrawingStage';
import DrawnHouse from './DrawnHouse';
import { beside, smallSx } from './houseAlone';
import { UnderTheSky, useLightOutside } from './Outdoors';
import type { Outside } from './outside';
import { describeHouse, roomsAtPlaces } from './pictureDescription';
import { aloneIn, drawnHouse, needsItsName, type LaidOutPlace, type PictureLayout } from './pictureLayout';
import { isOutdoors, roomsByPlace, type LabelSlot, type Rect } from './places';
import TapTarget, { tapOf, tappable, type Tappable } from './TapTarget';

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

/** The picture as it is read aloud before its parts: what it is and the weather it shows. */
function pictureText(outside: Outside, small: boolean): string {
    const picture = translate(small ? 'house_bild_nacht' : 'house_bild');
    const weather = outsideText(outside);
    return weather ? `${picture}. ${weather}` : picture;
}

/** What a free place does while a room is given one. */
const TAKING: Tappable = { does: 'take' };

/** Props of {@link Label}. */
interface LabelProps {
    readonly name: string;
    readonly slot: LabelSlot;
    readonly layout: PictureLayout;
    readonly tone: keyof typeof LABEL_COLORS;
    /** Whether something of it is not readable. */
    readonly unsure: boolean;
    /** What it names; given to `onTap`. */
    readonly target: string;
    /** Takes a tap on it; none where there is nothing to do. */
    readonly onTap?: (target: string) => void;
    /** Where it stands while the house is alone in the picture; for the name of a place beside it. */
    readonly alone?: LabelSlot;
    /** Whether the place is a free one. */
    readonly free?: boolean;
}

/** Where a name stands, in shares of the picture. */
const standing = ({ x, y, width }: LabelSlot, view: Rect): Record<'left' | 'top' | 'width', string> => ({
    left: `${((x - view.x) / view.width) * 100}%`,
    top: `${((y - view.y) / view.height) * 100}%`,
    width: `${(width / view.width) * 100}%`,
});

/** A name in the picture. */
const Label = memo(function Label({
    name,
    slot,
    layout: { view },
    tone,
    unsure,
    target,
    onTap,
    alone,
    free = false,
}: LabelProps): ReactElement {
    const { left, top, width: maxWidth } = standing(slot, view);
    const other = alone && standing(alone, view);
    return (
        <div
            aria-hidden
            className="house-label"
            data-house-label={tone}
            {...(onTap ? { 'data-house-tap': '', onClick: () => onTap(target) } : {})}
            {...(other ? beside(tone === 'quiet' || free ? 'gone' : 'moved') : {})}
            style={{
                left,
                top,
                maxWidth,
                fontWeight: tone === 'quiet' ? undefined : 600,
                zIndex: tone === 'quiet' ? undefined : 1,
                ...LABEL_COLORS[tone],
                ...(other && {
                    '--house-alone-left': other.left,
                    '--house-alone-top': other.top,
                    '--house-alone-width': other.width,
                }),
            }}
        >
            <span>{name}</span>
            {unsure ? <b>?</b> : null}
        </div>
    );
});

/** Props of {@link PlaceTap}. */
interface PlaceTapProps extends Tappable {
    readonly place: LaidOutPlace;
    /** The room as it is read aloud; none for a place without one, unless it takes one. */
    readonly says?: string;
    /** What a tap on a free place does, in words. */
    readonly hint?: string;
    /** What a tap is about, given to `onTap`: the id of the room, or of a free place. */
    readonly target?: string;
    readonly onTap: (target: string) => void;
}

/** What is heard and tapped at a place. */
const PlaceTap = memo(function PlaceTap({
    place: { id, tap: area, alone },
    says,
    hint,
    target,
    does,
    held,
    onTap,
}: PlaceTapProps): ReactElement {
    return (
        <TapTarget
            says={says}
            tap={target === undefined ? undefined : tapOf({ does, held }, () => onTap(target), hint)}
            area={area}
            marks={{
                'data-house-place': id,
                ...(needsItsName(area) ? { 'data-house-narrow': '' } : {}),
                ...(alone ? beside('gone') : {}),
            }}
        />
    );
});

/** Props of {@link DoorTap}. */
interface DoorTapProps extends Tappable {
    readonly area: Rect;
    /** The front door as it is read aloud; none without a lock. */
    readonly says?: string;
    readonly onTap: () => void;
}

/** What is heard and tapped at the front door. */
const DoorTap = memo(function DoorTap({ area, says, does, held, onTap }: DoorTapProps): ReactElement {
    return (
        <TapTarget
            says={says}
            tap={tapOf({ does, held }, onTap)}
            area={area}
            marks={{ 'data-house-door': '' }}
        />
    );
});

/** What hangs in the sky above the small house, by the part of the drawing that is seen. */
export interface InTheSky {
    /** What is to be seen of it, behind the house. */
    readonly seen: (view: Rect) => ReactNode;
    /** What is heard and tapped of it. */
    readonly tapped: (view: Rect) => ReactNode;
}

/** Props of {@link HousePicture}. */
export interface HousePictureProps {
    readonly list: Pick<DeviceList, 'rooms' | 'building'>;
    /** The Lage des Hauses; none while there is no device. */
    readonly situation?: HouseSituation;
    /** What stands out; the other names give way. */
    readonly highlight?: Highlight;
    /** Draws the house small at night, and above it what hangs in the sky. */
    readonly atNight?: InTheSky;
    /** Whether the drawn picture stays, as where it is no more than a ground. */
    readonly onlyDrawn?: boolean;
}

/**
 * The picture of the house.
 *
 * @param props - Component props, see {@link HousePictureProps}.
 * @param props.list - The Bauform and the rooms.
 * @param props.situation - The Lage des Hauses.
 * @param props.highlight - What stands out.
 * @param props.atNight - Draws it small at night, with this in the sky above it.
 * @param props.onlyDrawn - Whether the drawn picture stays.
 * @returns The picture.
 */
export default function HousePicture({
    list,
    situation,
    highlight,
    atNight,
    onlyDrawn = false,
}: HousePictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const { building } = list;
    const small = !!atNight;
    const light = useLightOutside(socket, small);
    const taken = useMemo(() => roomsByPlace(list), [list]);
    const door = situation && doorSituation(situation);

    const operation = useHouseOperation();
    // Too small to find a place in.
    const vacancy = small ? undefined : operation.vacancy;
    const placing = !!vacancy;
    const isThere = useCallback((place: string) => placing || taken.has(place), [placing, taken]);
    const { plan, layout: drawnLayout } = useMemo(
        () => drawnHouse(building, small, isThere),
        [building, small, isThere],
    );
    const renderedLayout = useMemo(() => renderedHouseLayout(building, isThere, small), [building, isThere, small]);
    const [shown, setShown] = useState<HouseScene>();
    // The picture of another Bauform is gone with it, whatever it was last told to be.
    const isRendered = shown?.building === building;
    const layout = isRendered ? renderedLayout : drawnLayout;
    const rooms = useMemo(() => roomsAtPlaces(plan.places, taken, situation), [plan, taken, situation]);
    const smoke = useMemo(
        () => new Set(rooms.flatMap(({ place, state }) => (state?.smoke === 'smoke' ? [place.id] : []))),
        [rooms],
    );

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

    const parts = rooms.flatMap(({ place: { id, opening }, room, state, garden }) => {
        const place = layout.places.get(id);
        if (!place) {
            return [];
        }
        const free = room ? undefined : vacancy;
        const tap: Tappable = free
            ? TAKING
            : room && operation.chooseRoom
              ? { does: 'choose' }
              : tappable(room && operation.room(room.id));
        return [{ place, outdoors: isOutdoors(opening), room, state, garden, free, tap }];
    });
    const doorMarked = !!highlight?.door;
    // While something stands out, the other names give way.
    const quiet = !highlight && !situation?.smoke.length;
    const speaks = ({ room, state }: (typeof parts)[number]): boolean =>
        state?.smoke === 'smoke' || (!!room && !!highlight?.rooms.has(room.id));
    const alone = !doorMarked && parts.filter(speaks).length === 1;
    const current = situation?.current !== false;
    const stage = { view: layout.view, sx: smallSx(layout) };
    const { view } = layout;
    const viewBox = `${view.x} ${view.y} ${view.width} ${view.height}`;
    const inTheSky = atNight ? (
        <DrawingStage {...stage}>
            <svg
                aria-hidden
                viewBox={viewBox}
                style={{ pointerEvents: 'none' }}
            >
                {atNight.seen(view)}
            </svg>
        </DrawingStage>
    ) : null;
    const description = describeHouse({ building, small, light, door, places: rooms });
    return (
        <UnderTheSky
            light={light}
            moon={!small}
            front={
                small ? null : (
                    <DrawingStage
                        {...stage}
                        current={current}
                    >
                        {parts.map(({ place, room, tap, state, garden, free }) => {
                            if (free) {
                                return (
                                    <Label
                                        key={place.id}
                                        name={free.label}
                                        slot={place.label}
                                        layout={layout}
                                        tone="marked"
                                        unsure={false}
                                        target={place.id}
                                        onTap={takePlace}
                                        alone={place.alone}
                                        free
                                    />
                                );
                            }
                            const alarm = state?.smoke === 'smoke';
                            const marked = !!room && !!highlight?.rooms.has(room.id);
                            return room && (alarm || marked || quiet) ? (
                                <Label
                                    key={place.id}
                                    name={room.name}
                                    slot={alone ? aloneIn(layout, place.label, !!place.alone) : place.label}
                                    layout={layout}
                                    tone={alarm ? 'alarm' : marked ? 'marked' : 'quiet'}
                                    unsure={!!(state?.unreadable || state?.unconfirmed || garden?.unsure)}
                                    target={room.id}
                                    onTap={tap.does && !tap.held ? tapRoom : undefined}
                                    alone={place.alone}
                                />
                            ) : null;
                        })}
                        {doorMarked || (door === 'unreadable' && quiet) ? (
                            <Label
                                name={translate('house_haustuer')}
                                slot={doorMarked ? aloneIn(layout, layout.doorLabel, false) : layout.doorLabel}
                                layout={layout}
                                tone={doorMarked ? 'marked' : 'quiet'}
                                unsure={door === 'unreadable'}
                                target=""
                                onTap={doorTap.does && !doorTap.held ? tapDoor : undefined}
                            />
                        ) : null}
                    </DrawingStage>
                )
            }
        >
            <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', filter: filterOf(current) }}>
                {inTheSky}
                <DrawnHouse
                    description={description}
                    smoke={smoke}
                />
                <RenderedHouse
                    // Never a picture of one Bauform below the taps of another.
                    key={building}
                    // Before every device has answered a picture would be made in vain.
                    description={onlyDrawn || situation?.loading ? undefined : description}
                    layout={renderedLayout}
                    onShown={setShown}
                />
                {/* The rendered picture has a sky of its own, which covers what hangs behind the drawn house. */}
                {isRendered ? inTheSky : null}
            </Box>
            {/* What is known of smoke holds without a connection too, so it stays red over the grey picture. */}
            {onlyDrawn ? null : (
                <SmokeOver
                    smoke={smoke}
                    layout={renderedLayout}
                    shown={isRendered}
                />
            )}
            <DrawingStage
                {...stage}
                current={current}
            >
                <svg
                    role="group"
                    aria-label={pictureText(light.outside, small)}
                    viewBox={viewBox}
                >
                    {atNight?.tapped(view)}
                    <DoorTap
                        area={layout.door}
                        says={door && doorText(door)}
                        {...doorTap}
                        onTap={tapDoor}
                    />
                    {parts.map(({ place, outdoors, room, tap, state, garden, free }) => (
                        <PlaceTap
                            key={place.id}
                            place={place}
                            says={
                                free ? free.says(place.id) : room && roomText(room.name, state, lang, outdoors, garden)
                            }
                            hint={free?.hint}
                            target={free ? place.id : room?.id}
                            {...tap}
                            onTap={free ? takePlace : tapRoom}
                        />
                    ))}
                </svg>
            </DrawingStage>
        </UnderTheSky>
    );
}
