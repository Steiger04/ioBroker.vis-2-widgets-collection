/**
 * The picture of the widget „Garten“: the beds with their plates before the house, the mowers on the lawn and the
 * Regentonnen behind them, and the light outside.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/GardenPicture
 * @remarks
 * Fills the positioned element around it. It has room for {@link BEDS_AT_ONCE} beds; where there are more, two buttons
 * in the sky go through them, the urgent ones first, so every bed can be reached. The plates are elements of the page:
 * their text never gets smaller than a text may be, and is cut off before it reaches the next one. Read aloud, a bed
 * says everything its plate says, and more.
 *
 * A tap on a bed waters it, and stops its water while it runs; one on a mower sends it off or to its station; one on the
 * light of a place outside switches it. In the preview of „Haus einrichten“ a tap chooses the room.
 */
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import { Box, IconButton } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import type { Building } from '@/widgets/families/house/shared/deviceList';
import DrawingStage, { unitOf, units } from '@/widgets/families/house/shared/drawing/DrawingStage';
import { LABEL_COLORS } from '@/widgets/families/house/shared/drawing/HousePicture';
import Outdoors from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import RaisedBed from '@/widgets/families/house/shared/drawing/RaisedBed';
import Sprinkler from '@/widgets/families/house/shared/drawing/Sprinkler';
import TapTarget, { tapOf, tappable, type Tap, type Tappable } from '@/widgets/families/house/shared/drawing/TapTarget';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import { outsideText } from '@/widgets/families/house/shared/outsideTexts';
import { useStrayTaps } from '@/widgets/families/house/shared/useStrayTaps';

import type { BarrelView } from './barrelView';
import { PLANTS } from './BedPlants';
import { bedAction, bedActionText, bedDeed } from './gardenMainAction';
import GardenBarrels, { drawnBarrels } from './GardenBarrels';
import GardenMowers, { drawnMowers, type MowerTap } from './GardenMowers';
import { GARDEN_SCENES, GARDEN_VIEW, NARROW_GARDEN_VIEW, type GardenScene } from './gardenScenes';
import type { BedView, OutdoorRoom, PlateText, PlateTopic } from './gardenView';
import { mowerAction, mowerActionText } from './mowerAction';
import type { MowerView } from './mowerView';

/** How many beds the picture has room for. */
export const BEDS_AT_ONCE = 3;

/** A bed of the picture: its size, how far down it stands, the middle of the row and the way to the next one. */
const BED = { width: 154, height: 24, y: 42, middle: 69, pitch: 188 } as const;

/** Where the plate of a bed stands below its upper edge, and what it may take up. */
const PLATE = { y: 18, width: 176 } as const;

/**
 * Below these widths of the picture (px) the plates are larger in the drawing, it keeps the beds alone, and the plates
 * have no room but for the value: its colour and the withered plants say the rest.
 */
const SMALL = 680;
const NARROW = 480;
const SMALLEST = 320;

/** The colours of a plate by what it says; the dark one is the family's for a text on the drawing. */
const PLATE_COLORS: Readonly<Record<PlateText['tone'], { background: string; color: string }>> = {
    quiet: LABEL_COLORS.marked,
    dry: { background: '#ffd591', color: '#14181e' },
    alarm: LABEL_COLORS.alarm,
    unsure: LABEL_COLORS.quiet,
};

/** What is different in a small picture. */
const SMALL_SX = {
    '& .house-label': { fontSize: `max(11px, ${units(18)})`, fontWeight: 600 },
    [`@container (max-width: ${SMALL}px)`]: {
        '& .house-label': { fontSize: `max(11px, ${units(21)})` },
    },
    [`@container (max-width: ${NARROW}px)`]: {
        '--house-unit': unitOf(NARROW_GARDEN_VIEW),
        left: `calc(50% + ${units(
            GARDEN_VIEW.x + GARDEN_VIEW.width / 2 - NARROW_GARDEN_VIEW.x - NARROW_GARDEN_VIEW.width / 2,
        )})`,
    },
    [`@container (max-width: ${SMALLEST}px)`]: { '& [data-garden-more]': { display: 'none' } },
};

/** Where the bed at a place of the row begins: the row stands in the middle, however many there are. */
const bedAt = (index: number, count: number): number =>
    BED.middle - BED.width / 2 + (index - (count - 1) / 2) * BED.pitch;

/** The picture as it is read aloud before its parts. */
const usePictureText = (): string =>
    [translate('house_garten_bild'), outsideText(useDrawnOutside())].filter(Boolean).join('. ');

/** The drawing with what it says. */
function Scene({ children }: { children: React.ReactNode }): ReactElement {
    const { x, y, width, height } = GARDEN_VIEW;
    return (
        <svg
            role="group"
            aria-label={usePictureText()}
            viewBox={`${x} ${y} ${width} ${height}`}
        >
            {children}
        </svg>
    );
}

/** Props of {@link Plate}. */
interface PlateProps {
    readonly plate: PlateText;
    /** Where it stands, with its upper edge. */
    readonly x: number;
    readonly y: number;
    /** The widest it may be. */
    readonly width: number;
    /** Which share of it lies left of {@link x}. */
    readonly left?: number;
}

/** A plate. */
function Plate({ plate, x, y, width, left = 0.5 }: PlateProps): ReactElement {
    const { text, more, tone } = plate;
    return (
        <div
            aria-hidden
            className="house-label"
            data-garden-plate={tone}
            style={{
                left: `${((x - GARDEN_VIEW.x) / GARDEN_VIEW.width) * 100}%`,
                top: `${((y - GARDEN_VIEW.y) / GARDEN_VIEW.height) * 100}%`,
                maxWidth: `${(width / GARDEN_VIEW.width) * 100}%`,
                ...(left === 0.5 ? {} : { transform: `translateX(${-100 * left}%)` }),
                ...PLATE_COLORS[tone],
            }}
        >
            <span>
                {text}
                {more ? <span data-garden-more=""> {more}</span> : null}
            </span>
        </div>
    );
}

/** The buttons that go through the beds. */
function Pager({
    first,
    last,
    total,
    onTurn,
}: {
    first: number;
    last: number;
    total: number;
    onTurn: (by: 1 | -1) => void;
}): ReactElement {
    const step = (by: 1 | -1, label: string, disabled: boolean): ReactElement => (
        <IconButton
            size="small"
            color="inherit"
            aria-label={label}
            title={label}
            // Not `disabled`: the focus stays where the last bed was reached.
            aria-disabled={disabled || undefined}
            onClick={() => !disabled && onTurn(by)}
            sx={{
                p: 0.5,
                opacity: disabled ? 0.4 : 1,
                '&.Mui-focusVisible': { outline: '2px solid currentColor', outlineOffset: -2 },
            }}
        >
            {by < 0 ? <ChevronLeft /> : <ChevronRight />}
        </IconButton>
    );
    return (
        <Box
            role="group"
            aria-label={translate('house_beete_blaettern')}
            data-garden-pager=""
            sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                display: 'flex',
                alignItems: 'center',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 500,
                fontVariantNumeric: 'tabular-nums',
                ...LABEL_COLORS.quiet,
            }}
        >
            {step(-1, translate('house_beete_zurueck'), first === 1)}
            <span aria-live="polite">
                {translate('house_beete_von', first === last ? String(first) : `${first}–${last}`, String(total))}
            </span>
            {step(1, translate('house_beete_weiter'), last === total)}
        </Box>
    );
}

/** The light of a place outside with its tap. */
function Light({
    scene,
    outdoors: { place, room, state, hasLamp, says },
    tap,
    onTap,
}: {
    scene: GardenScene;
    outdoors: OutdoorRoom;
    tap: Tappable;
    onTap: () => void;
}): ReactElement | null {
    const light = scene.lights[place];
    return light ? (
        <TapTarget
            says={says}
            tap={tapOf(tap, onTap)}
            area={light.area}
            marks={{ 'data-house-place': place, 'data-house-room': room.id }}
        >
            <light.Lights
                hasLamp={hasLamp}
                light={state?.light}
                window={state?.window}
                smoke={state?.smoke}
            />
        </TapTarget>
    ) : null;
}

/**
 * A bed with its tap. What the tap does changes as its valve reports, so one that was meant to stop the water never
 * starts it ({@link useStrayTaps}).
 */
function Bed({
    bed,
    x,
    tap,
    current,
}: {
    bed: BedView;
    x: number;
    tap: Tap | undefined;
    current: boolean;
}): ReactElement {
    const { id, says, dry, plant, water } = bed;
    const strayTaps = useStrayTaps(bedDeed(water) ?? '');
    const Plants = PLANTS[plant % PLANTS.length];
    return (
        <g {...strayTaps}>
            <TapTarget
                says={says}
                tap={tap}
                area={{ x: x - 6, y: -26, width: 166, height: 96 }}
                marks={{ 'data-garden-bed': id }}
            >
                <g transform={`translate(${x} ${BED.y})`}>
                    <RaisedBed
                        width={BED.width}
                        height={BED.height}
                        dry={dry}
                    >
                        <Plants
                            width={BED.width}
                            wilted={dry}
                        />
                        <Sprinkler
                            width={BED.width}
                            // What ran before the connection was lost may have ended since.
                            water={current || water === 'none' ? water : 'pending'}
                        />
                    </RaisedBed>
                </g>
            </TapTarget>
        </g>
    );
}

/** Props of {@link GardenPicture}. */
export interface GardenPictureProps {
    readonly building: Building;
    /** The beds in the order they are gone through. */
    readonly beds: readonly BedView[];
    readonly mowers: readonly MowerView[];
    readonly barrels: readonly BarrelView[];
    /** The places outside that have a room. */
    readonly rooms: readonly OutdoorRoom[];
    /** What the plates speak of; without one they say the names of what they stand at. */
    readonly topic: PlateTopic | undefined;
    /** Whether what the picture shows is of now. */
    readonly current: boolean;
    /** Whether it is only to be looked at, without plates and buttons. */
    readonly bare?: boolean;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link GardenPictureProps}.
 * @param props.building - The Bauform: a flat has a balcony.
 * @param props.beds - The beds.
 * @param props.mowers - The mowers.
 * @param props.barrels - The Regentonnen.
 * @param props.rooms - The places outside with their rooms.
 * @param props.topic - What the plates say.
 * @param props.current - Whether it is of now.
 * @param props.bare - Whether it is only to be looked at.
 * @returns The picture.
 */
export default function GardenPicture({
    building,
    beds,
    mowers,
    barrels,
    rooms,
    topic,
    current,
    bare,
}: GardenPictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const { room: lightOf, garden, chooseRoom } = useHouseOperation();
    const [page, setPage] = useState(0);
    const last = Math.max(0, Math.ceil(beds.length / BEDS_AT_ONCE) - 1);
    // Beds may go from the list while the last of them are shown.
    const at = Math.min(page, last);
    const shown = beds.slice(at * BEDS_AT_ONCE, (at + 1) * BEDS_AT_ONCE);
    const strayTaps = useStrayTaps(shown.map(({ id }) => id).join(' '));
    const scene = GARDEN_SCENES[building];
    const drawn = drawnMowers(mowers);
    const standing = drawnBarrels(barrels);
    /** In the preview a tap chooses the room of what is tapped. */
    const choosing = (id: string | undefined): Tap | undefined =>
        chooseRoom && id !== undefined ? tapOf({ does: 'choose' }, () => chooseRoom(id)) : undefined;
    const nameOn = (name: string): PlateText | undefined => (current ? { text: name, tone: 'quiet' } : undefined);
    const tapOnBed = (bed: BedView): Tap | undefined => {
        const action = chooseRoom ? undefined : bedAction(bed, garden);
        return action
            ? {
                  hint: action.held ? undefined : bedActionText(action, bed, lang),
                  held: !!action.held,
                  onTap: action.run,
              }
            : choosing(bed.room);
    };
    const tapOnMower = ({ id, lasts, room }: MowerView): MowerTap | undefined => {
        const action = chooseRoom ? undefined : mowerAction(id, garden);
        const tap = action
            ? {
                  hint: action.held ? undefined : mowerActionText(action, lasts, lang),
                  held: !!action.held,
                  onTap: action.run,
              }
            : choosing(room);
        return tap && { ...tap, does: action?.does ?? '' };
    };
    /** The plate of a bed. One whose water somebody has to look after says so whatever the others speak of. */
    const plateOn = ({ name, alarm, plates }: BedView): PlateText | undefined =>
        alarm ? plates.water : topic === undefined ? nameOn(name) : plates[topic];

    const lights = rooms.map(outdoors => {
        const { id } = outdoors.room;
        return (
            <Light
                key={id}
                scene={scene}
                outdoors={outdoors}
                tap={chooseRoom ? { does: 'choose' } : tappable(lightOf(id))}
                onTap={() => (chooseRoom ? chooseRoom(id) : lightOf(id)?.run())}
            />
        );
    });
    const isInFront = (_light: ReactElement, index: number): boolean => !!scene.lights[rooms[index].place]?.front;
    return (
        <Outdoors
            connection={socket}
            front={
                bare ? undefined : (
                    <>
                        <DrawingStage
                            view={GARDEN_VIEW}
                            sx={SMALL_SX}
                            current={current}
                        >
                            {shown.map((bed, index) => {
                                const plate = plateOn(bed);
                                return plate ? (
                                    <Plate
                                        key={bed.id}
                                        plate={plate}
                                        x={bedAt(index, shown.length) + BED.width / 2}
                                        y={BED.y + PLATE.y}
                                        width={PLATE.width}
                                    />
                                ) : null;
                            })}
                            {standing.map(({ barrel, plate: at }) => {
                                // They hold water and speak with it.
                                const plate =
                                    topic === 'water'
                                        ? barrel.plate
                                        : topic === undefined
                                          ? nameOn(barrel.name)
                                          : undefined;
                                return plate ? (
                                    <Plate
                                        key={barrel.id}
                                        plate={plate}
                                        {...at}
                                    />
                                ) : null;
                            })}
                            {drawn.map(({ mower, plate: at }) => {
                                const plate =
                                    topic === 'mower' || mower.urgent
                                        ? mower.plate
                                        : topic === undefined
                                          ? nameOn(mower.name)
                                          : undefined;
                                return plate ? (
                                    <Plate
                                        key={mower.id}
                                        plate={plate}
                                        {...at}
                                    />
                                ) : null;
                            })}
                        </DrawingStage>
                        {last > 0 ? (
                            <Pager
                                first={at * BEDS_AT_ONCE + 1}
                                last={at * BEDS_AT_ONCE + shown.length}
                                total={beds.length}
                                onTurn={by => setPage(at + by)}
                            />
                        ) : null}
                    </>
                )
            }
        >
            <DrawingStage
                view={GARDEN_VIEW}
                sx={SMALL_SX}
                current={current}
            >
                <Scene>
                    <scene.Ground />
                    {lights.filter((light, index) => !isInFront(light, index))}
                    <GardenBarrels
                        barrels={standing}
                        tapOn={({ room }) => choosing(room)}
                    />
                    <GardenMowers
                        mowers={drawn}
                        tapOn={tapOnMower}
                    />
                    <g {...strayTaps}>
                        {shown.map((bed, index) => (
                            <Bed
                                key={bed.id}
                                bed={bed}
                                x={bedAt(index, shown.length)}
                                tap={tapOnBed(bed)}
                                current={current}
                            />
                        ))}
                    </g>
                    {lights.filter(isInFront)}
                </Scene>
            </DrawingStage>
        </Outdoors>
    );
}
