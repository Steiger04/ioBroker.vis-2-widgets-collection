/**
 * The picture of the widget „Garten“: the beds with their plates before the house, the mowers on the lawn and the
 * Regentonnen behind them, and the light outside.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/GardenPicture
 * @remarks
 * Fills the positioned element around it. The picture below is only to be seen: the drawn one, and over it the gerechnetes
 * one where there is one (`RenderedGarden`), which has everything in the same places. What is read and tapped lies over
 * both and goes by the one that is seen, so a plate stays on its bed while the next picture is made.
 *
 * It has room for {@link BEDS_AT_ONCE} beds; where there are more, two buttons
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
import { useContext, useState, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import type { Building } from '@/widgets/families/house/shared/deviceList';
import DrawingStage, {
    filterOf,
    LABEL_PADDING,
    unitOf,
    units,
} from '@/widgets/families/house/shared/drawing/DrawingStage';
import {
    GARDEN_BED,
    GARDEN_SMOKE,
    GARDEN_VIEW,
    NARROW,
    NARROW_GARDEN_VIEW,
} from '@/widgets/families/house/shared/drawing/gardenPlan';
import { LABEL_COLORS } from '@/widgets/families/house/shared/drawing/HousePicture';
import { OutdoorSmoke } from '@/widgets/families/house/shared/drawing/outdoorParts';
import { UnderTheSky, useLightOutside } from '@/widgets/families/house/shared/drawing/Outdoors';
import { useDrawnOutside } from '@/widgets/families/house/shared/drawing/outside';
import { describeOutside } from '@/widgets/families/house/shared/drawing/pictureDescription';
import RaisedBed from '@/widgets/families/house/shared/drawing/RaisedBed';
import Sprinkler from '@/widgets/families/house/shared/drawing/Sprinkler';
import TapTarget, { tapOf, tappable, type Tap, type Tappable } from '@/widgets/families/house/shared/drawing/TapTarget';
import FittingText from '@/widgets/families/house/shared/FittingText';
import { useHouseOperation, type GardenAction } from '@/widgets/families/house/shared/HouseOperation';
import { outsideText } from '@/widgets/families/house/shared/outsideTexts';
import {
    gardenSceneOf,
    type BarrelInScene,
    type BedInScene,
    type BedsScene,
    type MowerInScene,
    type PlaceInScene,
} from '@/widgets/families/house/shared/rendering/gardenScene';
import { SmokeLayer } from '@/widgets/families/house/shared/rendering/SmokeOver';
import { useStrayTaps } from '@/widgets/families/house/shared/useStrayTaps';
import { SCALE_BOUNDS } from '@/widgets/families/shared/scaleRule';

import type { BarrelView } from './barrelView';
import { PLANTS } from './BedPlants';
import { bedAction, bedActionText, bedDeed } from './gardenMainAction';
import GardenBarrels, { BarrelTaps, drawnBarrels, type DrawnBarrel } from './GardenBarrels';
import GardenMowers, { drawnMowers, mowersSeen, MowerTaps, type DrawnMower, type MowerTap } from './GardenMowers';
import { GARDEN_SCENES, type GardenScene } from './gardenScenes';
import type { BedView, OutdoorRoom, PlateTopic } from './gardenView';
import { mowerAction, mowerActionText } from './mowerAction';
import type { MowerView } from './mowerView';
import { keptApart, type PlateSpot } from './plateSpots';
import type { PlateText } from './plateTexts';
import RenderedGarden from './RenderedGarden';
import useBeganEach from './useBeganEach';

/** How many beds the picture has room for. */
export const BEDS_AT_ONCE = 3;

/** A bed of the picture, the middle of the row and the way to the next one. */
const BED = { ...GARDEN_BED, middle: 69, pitch: 188 } as const;

/** Where the plate of a bed stands below its upper edge, and what it may take up. */
const PLATE = { y: 18, width: 176 } as const;

/** Below this width of the picture (px) the plates are larger in the drawing. */
const SMALL = 680;

/** The colours of a plate by what it says; the dark one is the family's for a text on the drawing. */
const PLATE_COLORS: Readonly<Record<PlateText['tone'], { background: string; color: string }>> = {
    quiet: LABEL_COLORS.marked,
    dry: { background: '#ffd591', color: '#14181e' },
    alarm: LABEL_COLORS.alarm,
    unsure: LABEL_COLORS.quiet,
};

/** What is different in a small picture. */
const SMALL_SX = {
    '& .house-label': { fontSize: `max(${SCALE_BOUNDS.minText}px, ${units(18)})`, fontWeight: 600 },
    [`@container (max-width: ${SMALL}px)`]: {
        '& .house-label': { fontSize: `max(${SCALE_BOUNDS.minText}px, ${units(21)})` },
    },
    [`@container (max-width: ${NARROW}px)`]: {
        '--house-unit': unitOf(NARROW_GARDEN_VIEW),
        left: `calc(50% + ${units(
            GARDEN_VIEW.x + GARDEN_VIEW.width / 2 - NARROW_GARDEN_VIEW.x - NARROW_GARDEN_VIEW.width / 2,
        )})`,
    },
};

/** Where the bed at a place of the row begins: the row stands in the middle, however many there are. */
const bedAt = (index: number, count: number): number =>
    BED.middle - BED.width / 2 + (index - (count - 1) / 2) * BED.pitch;

/** Where the plate of a bed stands that begins at an x. */
const plateAbove = (x: number): PlateSpot => ({
    x: x + BED.width / 2,
    y: BED.y + PLATE.y,
    width: PLATE.width,
    left: 0.5,
});

/**
 * Where the plate of a bed stands.
 *
 * @param index - The place of the bed in the row.
 * @param count - How many beds are in the row.
 * @returns The place.
 */
export const bedPlate = (index: number, count: number): PlateSpot => plateAbove(bedAt(index, count));

const VIEW_BOX = `${GARDEN_VIEW.x} ${GARDEN_VIEW.y} ${GARDEN_VIEW.width} ${GARDEN_VIEW.height}`;

/** The picture as it is read aloud before its parts. */
const usePictureText = (): string =>
    [translate('house_garten_bild'), outsideText(useDrawnOutside())].filter(Boolean).join('. ');

/** What is heard and tapped of the picture. */
function Taps({ children }: { children: ReactNode }): ReactElement {
    return (
        <svg
            role="group"
            aria-label={usePictureText()}
            viewBox={VIEW_BOX}
        >
            {children}
        </svg>
    );
}

/** A plate that is shown. */
interface ShownPlate {
    /** The id of the device it stands at. */
    readonly id: string;
    readonly plate: PlateText;
    readonly spot: PlateSpot;
}

/** A plate at its place. */
function Plate({
    plate,
    spot: { x, y, width, left },
}: {
    readonly plate: PlateText;
    readonly spot: PlateSpot;
}): ReactElement {
    const { texts, tone } = plate;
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
            <FittingText
                texts={texts}
                room={`(${units(width)} - ${2 * LABEL_PADDING}em)`}
            />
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

/** A bed in the row, from where it begins. */
interface BedInRow {
    readonly bed: BedView;
    readonly x: number;
}

/** What a bed and its water are drawn with: what ran before the connection was lost may have ended since. */
const waterNow = ({ water }: BedView, current: boolean): BedView['water'] =>
    current || water === 'none' ? water : 'pending';

/** Whether the lights of a place stand before the beds. */
const isInFront = (scene: GardenScene, { place }: OutdoorRoom): boolean => !!scene.lights[place]?.front;

/** The picture as it is drawn. */
function DrawnGarden({
    scene,
    beds,
    mowers,
    barrels,
    rooms,
    current,
}: {
    scene: GardenScene;
    beds: readonly BedInRow[];
    mowers: readonly DrawnMower[];
    barrels: readonly DrawnBarrel[];
    rooms: readonly OutdoorRoom[];
    current: boolean;
}): ReactElement {
    const lightsOf = (those: readonly OutdoorRoom[]): ReactNode =>
        those.map(({ place, room, state }) => {
            const light = scene.lights[place];
            return light ? (
                <light.Lights
                    key={room.id}
                    hasLamp={!!state?.hasLamp}
                    light={state?.light}
                    window={state?.window}
                    smoke={state?.smoke}
                />
            ) : null;
        });
    return (
        <DrawingStage
            view={GARDEN_VIEW}
            sx={SMALL_SX}
        >
            <svg
                aria-hidden
                viewBox={VIEW_BOX}
                style={{ pointerEvents: 'none' }}
            >
                <scene.Ground />
                {lightsOf(rooms.filter(one => !isInFront(scene, one)))}
                <GardenBarrels barrels={barrels} />
                <GardenMowers mowers={mowers} />
                {beds.map(({ bed, x }) => {
                    const Plants = PLANTS[bed.plant % PLANTS.length];
                    return (
                        <g
                            key={bed.id}
                            transform={`translate(${x} ${BED.y})`}
                        >
                            <RaisedBed
                                width={BED.width}
                                height={BED.height}
                                dry={bed.dry}
                                fixture={
                                    <Sprinkler
                                        width={BED.width}
                                        water={waterNow(bed, current)}
                                    />
                                }
                            >
                                <Plants
                                    width={BED.width}
                                    wilted={bed.dry}
                                />
                            </RaisedBed>
                        </g>
                    );
                })}
                {lightsOf(rooms.filter(one => isInFront(scene, one)))}
            </svg>
        </DrawingStage>
    );
}

/**
 * What is heard and tapped of a bed. What the tap does changes as its valve reports, so one that was meant to stop the
 * water never starts it ({@link useStrayTaps}).
 */
function BedTap({ bed: { id, says, water }, x, tap }: BedInRow & { tap: Tap | undefined }): ReactElement {
    const strayTaps = useStrayTaps(bedDeed(water));
    return (
        <g {...strayTaps}>
            <TapTarget
                says={says}
                tap={tap}
                area={{ x: x - 6, y: -26, width: 166, height: 96 }}
                marks={{ 'data-garden-bed': id }}
            />
        </g>
    );
}

/** The tap that does something in the garden, with what it does in words; none where there is nothing to do. */
const tapDoing = (action: GardenAction | undefined, textOf: (action: GardenAction) => string): Tap | undefined =>
    action && {
        hint: action.held ? undefined : textOf(action),
        held: !!action.held,
        onTap: action.run,
    };

/** A bed as the gerechnetes Bild shows it: its water is no part of that. */
const bedInScene = ({ bed: { id, plant, dry, water }, x }: BedInRow): BedInScene => ({
    id,
    x,
    plant: (plant % PLANTS.length) as BedInScene['plant'],
    ...(dry ? { dry } : {}),
    ...(water === 'none' ? {} : { sprinkler: true }),
});

/** A mower as the gerechnetes Bild shows it. */
const mowerInScene = ({ mower: { id }, look, at, station, reach }: DrawnMower): MowerInScene => ({
    id,
    look,
    at,
    station,
    ...(look === 'mowing' ? { reach } : {}),
});

/** A Regentonne as the gerechnetes Bild shows it. */
const barrelInScene = ({ barrel: { level }, at }: DrawnBarrel): BarrelInScene => ({
    at,
    ...(level === undefined ? {} : { level }),
});

/** A place outside as the gerechnetes Bild shows it. */
const placeInScene = ({ place, state }: OutdoorRoom): PlaceInScene => ({
    id: place,
    ...(state?.hasLamp ? { light: state.light === 'on' ? 'on' : 'off' } : {}),
    ...(state?.window && state.window !== 'closed' ? { window: state.window } : {}),
});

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
    /** Whether some device has not answered yet: before that a gerechnetes Bild would be made in vain. */
    readonly loading: boolean;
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
 * @param props.loading - Whether some device has not answered yet.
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
    loading,
    bare,
}: GardenPictureProps): ReactElement {
    const { socket, lang } = useContext(CollectionContext);
    const { room: lightOf, garden, chooseRoom } = useHouseOperation();
    const [page, setPage] = useState(0);
    const last = Math.max(0, Math.ceil(beds.length / BEDS_AT_ONCE) - 1);
    // Beds may go from the list while the last of them are shown.
    const at = Math.min(page, last);
    const wanted = beds.slice(at * BEDS_AT_ONCE, (at + 1) * BEDS_AT_ONCE);
    const row = wanted.map((bed, index): BedInRow => ({ bed, x: bedAt(index, wanted.length) }));
    const scene = GARDEN_SCENES[building];
    const drawn = drawnMowers(mowers);
    const standing = drawnBarrels(barrels);
    const light = useLightOutside(socket);
    const began = {
        mowers: useBeganEach(drawn.filter(({ look }) => look === 'mowing').map(({ mower }) => mower.id)),
        water: useBeganEach(beds.filter(bed => waterNow(bed, current) === 'running').map(({ id }) => id)),
    };

    const [seen, setSeen] = useState<BedsScene>();
    // The picture of another Bauform is gone with it, whatever it was last told to be.
    const rendered = seen?.building === building ? seen : undefined;
    /** The beds and the mowers of the picture that is seen: those of the last page until the next one is there. */
    const shown = rendered
        ? rendered.beds.flatMap(({ id, x }): readonly BedInRow[] => {
              const bed = beds.find(one => one.id === id);
              return bed ? [{ bed, x }] : [];
          })
        : row;
    const seenMowers = rendered ? mowersSeen(mowers, rendered.mowers) : drawn;
    const strayTaps = useStrayTaps(shown.map(({ bed }) => bed.id).join(' '));
    /** In the preview a tap chooses the room of what is tapped. */
    const choosing = (id: string | undefined): Tap | undefined =>
        chooseRoom && id !== undefined ? tapOf({ does: 'choose' }, () => chooseRoom(id)) : undefined;
    const nameOn = (name: string): PlateText | undefined => (current ? { texts: [name], tone: 'quiet' } : undefined);
    const tapOnBed = (bed: BedView): Tap | undefined =>
        chooseRoom ? choosing(bed.room) : tapDoing(bedAction(bed, garden), action => bedActionText(action, bed, lang));
    const tapOnMower = ({ id, lasts, room }: MowerView): MowerTap | undefined => {
        const action = chooseRoom ? undefined : mowerAction(id, garden);
        const tap = chooseRoom ? choosing(room) : tapDoing(action, one => mowerActionText(one, lasts, lang));
        return tap && { ...tap, does: action?.does };
    };
    /** The plate of a bed. One whose water somebody has to look after says so whatever the others speak of. */
    const plateOn = ({ name, alarm, plates }: BedView): PlateText | undefined =>
        alarm ? plates.water : topic === undefined ? nameOn(name) : plates[topic];

    /** What stands at a place of the picture; nothing where its plate has nothing to say. */
    const plateAt = (id: string, plate: PlateText | undefined, spot: PlateSpot): readonly ShownPlate[] =>
        plate ? [{ id, plate, spot }] : [];
    const plates = [
        ...shown.flatMap(({ bed, x }) => plateAt(bed.id, plateOn(bed), plateAbove(x))),
        ...standing.flatMap(({ barrel: { id, name, plate }, plate: spot }) =>
            // They hold water and speak with it.
            plateAt(id, topic === 'water' ? plate : topic === undefined ? nameOn(name) : undefined, spot),
        ),
        ...seenMowers.flatMap(({ mower: { id, name, plate, urgent }, plate: spot }) =>
            plateAt(id, topic === 'mower' || urgent ? plate : topic === undefined ? nameOn(name) : undefined, spot),
        ),
    ];
    const spots = keptApart(plates.map(({ spot }) => spot));

    const lightsOf = (those: readonly OutdoorRoom[]): ReactNode =>
        those.map(({ place, room: { id }, says }) => {
            const area = scene.lights[place]?.area;
            const tap: Tappable = chooseRoom ? { does: 'choose' } : tappable(lightOf(id));
            return area ? (
                <TapTarget
                    key={id}
                    says={says}
                    tap={tapOf(tap, () => (chooseRoom ? chooseRoom(id) : lightOf(id)?.run()))}
                    area={area}
                    marks={{ 'data-house-place': place, 'data-house-room': id }}
                />
            ) : null;
        });
    const smoke = rooms.filter(({ place, state }) => state?.smoke === 'smoke' && place in GARDEN_SMOKE);
    return (
        <UnderTheSky
            light={light}
            front={
                bare ? undefined : (
                    <>
                        <DrawingStage
                            view={GARDEN_VIEW}
                            sx={SMALL_SX}
                            current={current}
                        >
                            {plates.map(({ id, plate }, index) => (
                                <Plate
                                    key={id}
                                    plate={plate}
                                    spot={spots[index]}
                                />
                            ))}
                        </DrawingStage>
                        {last > 0 ? (
                            <Pager
                                first={at * BEDS_AT_ONCE + 1}
                                last={at * BEDS_AT_ONCE + wanted.length}
                                total={beds.length}
                                onTurn={by => setPage(at + by)}
                            />
                        ) : null}
                    </>
                )
            }
        >
            <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', filter: filterOf(current) }}>
                <DrawnGarden
                    scene={scene}
                    beds={row}
                    mowers={drawn}
                    barrels={standing}
                    rooms={rooms}
                    current={current}
                />
                {bare ? null : (
                    <RenderedGarden
                        // Never a picture of one Bauform below the taps of another.
                        key={building}
                        scene={
                            loading
                                ? undefined
                                : gardenSceneOf({
                                      building,
                                      outside: describeOutside(light),
                                      places: rooms.map(placeInScene),
                                      beds: row.map(bedInScene),
                                      mowers: drawn.map(mowerInScene),
                                      barrels: standing.map(barrelInScene),
                                  })
                        }
                        water={new Map(beds.map(bed => [bed.id, waterNow(bed, current)]))}
                        began={began}
                        onShown={setSeen}
                    />
                )}
            </Box>
            {/* What is known of smoke holds without a connection too, so it stays red over the grey picture. */}
            {smoke.length && !bare ? (
                <SmokeLayer
                    view={GARDEN_VIEW}
                    sx={SMALL_SX}
                    shown={!!rendered}
                >
                    {smoke.map(({ place }) => (
                        <OutdoorSmoke
                            key={place}
                            {...GARDEN_SMOKE[place]}
                        />
                    ))}
                </SmokeLayer>
            ) : null}
            <DrawingStage
                view={GARDEN_VIEW}
                sx={SMALL_SX}
                current={current}
            >
                <Taps>
                    {lightsOf(rooms.filter(one => !isInFront(scene, one)))}
                    <BarrelTaps
                        barrels={standing}
                        tapOn={({ room }) => choosing(room)}
                    />
                    <MowerTaps
                        mowers={seenMowers}
                        tapOn={tapOnMower}
                        began={began.mowers}
                    />
                    <g {...strayTaps}>
                        {shown.map(({ bed, x }) => (
                            <BedTap
                                key={bed.id}
                                bed={bed}
                                x={x}
                                tap={tapOnBed(bed)}
                            />
                        ))}
                    </g>
                    {lightsOf(rooms.filter(one => isInFront(scene, one)))}
                </Taps>
            </DrawingStage>
        </UnderTheSky>
    );
}
