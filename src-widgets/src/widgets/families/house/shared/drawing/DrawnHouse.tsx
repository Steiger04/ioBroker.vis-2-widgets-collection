/**
 * The gezeichnetes Bild of the house: the Bauform as its Bildbeschreibung says, drawn from React elements.
 *
 * @module widgets/families/house/shared/drawing/DrawnHouse
 * @remarks
 * Fills the positioned element around it, in a `Drawing`: the house as large as its view fits, standing on the lower
 * edge, the garden to every edge. Only to be seen: it is not read aloud and takes no tap; what does lies over it
 * (`HousePicture`), where its layout says (`drawnHouse`).
 *
 * Smoke is no part of the description. It lies over any picture; only this one lets it glow behind the frame of its own
 * window, so it is told where there is some.
 *
 * A change redraws only the place it is about: every place, the garden and the walls are drawn for themselves.
 */
import { memo, type ReactElement } from 'react';

import Balcony from './Balcony';
import { BeforeWindows, Building } from './Building';
import DrawingStage from './DrawingStage';
import FrontDoor, { Entrance } from './FrontDoor';
import GarageGate from './GarageGate';
import { Garden } from './Garden';
import GardenPlace from './GardenPlace';
import { beside, smallSx } from './houseAlone';
import type { OutdoorLook } from './outdoorParts';
import { usePaint } from './paints';
import { path } from './pathText';
import type { HouseDescription, PlaceDescription } from './pictureDescription';
import { drawnHouse } from './pictureLayout';
import { isOutdoors, type BuildingPlan, type OutdoorArea, type Place, type Rect, type Spill } from './places';
import RoomWindow from './RoomWindow';
import Terrace from './Terrace';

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

/** A place outside the walls, from its upper left corner. */
function OutdoorPlace({ area: { make, width, height }, ...look }: OutdoorLook & { area: OutdoorArea }): ReactElement {
    switch (make) {
        case 'balcony':
            return (
                <Balcony
                    width={width}
                    height={height}
                    {...look}
                />
            );
        case 'pergola':
            return (
                // From the wall to the left.
                <g transform={`translate(${width} ${height}) scale(-1 1)`}>
                    <Terrace
                        width={width}
                        height={height}
                        {...look}
                    />
                </g>
            );
        case 'bed':
            return (
                <g transform={`translate(0 ${height})`}>
                    <GardenPlace
                        width={width}
                        {...look}
                    />
                </g>
            );
    }
}

/** Props of {@link DrawnPlace}. */
interface DrawnPlaceProps extends Omit<PlaceDescription, 'id'> {
    readonly place: Place;
    readonly garage: Rect | undefined;
    readonly smoke: boolean;
}

/** A place with what its room shows. */
const DrawnPlace = memo(function DrawnPlace({
    place: { id, opening, beside: isBeside },
    garage,
    smoke,
    ...seen
}: DrawnPlaceProps): ReactElement | null {
    const at = opening === 'gate' ? garage : opening;
    const { light, window } = seen;
    const look = { light, window, ...(smoke ? { smoke: 'smoke' as const } : {}) };
    return at ? (
        <g
            data-house-drawn={id}
            transform={`translate(${at.x} ${at.y})`}
            {...(isBeside ? beside('gone') : {})}
        >
            {opening === 'gate' ? (
                <GarageGate
                    garage={at}
                    {...look}
                />
            ) : isOutdoors(opening) ? (
                <OutdoorPlace
                    area={opening}
                    // One that is off is described only where there is a lamp.
                    hasLamp={!!light}
                    water={seen.water}
                    mower={seen.mower}
                    {...look}
                />
            ) : (
                <RoomWindow
                    shape={opening}
                    {...look}
                />
            )}
        </g>
    ) : null;
});

/** The front door. */
const DrawnDoor = memo(function DrawnDoor({
    door: { x, y, height },
    unlocked,
}: {
    door: BuildingPlan['door'];
    unlocked: boolean;
}): ReactElement {
    return (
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
    );
});

/** Props of {@link DrawnHouse}. */
export interface DrawnHouseProps {
    readonly description: HouseDescription;
    /** The ids of the places with smoke. */
    readonly smoke: ReadonlySet<string>;
}

/**
 * The drawn house.
 *
 * @param props - Component props, see {@link DrawnHouseProps}.
 * @param props.description - What is to be seen.
 * @param props.smoke - The places with smoke.
 * @returns The picture.
 */
export default function DrawnHouse({ description, smoke }: DrawnHouseProps): ReactElement {
    const { building, small, doorUnlocked, places } = description;
    const seen = new Map(places.map(({ id, ...what }) => [id, what]));
    const { plan } = drawnHouse(building, small, id => seen.has(id));
    const { view, garage, door } = plan;
    return (
        <DrawingStage
            view={view}
            sx={smallSx(plan)}
        >
            <svg
                aria-hidden
                data-house-drawn-picture=""
                viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
                style={{ pointerEvents: 'none' }}
            >
                <Garden
                    form={building}
                    terrace={seen.has('terrace')}
                    garden={seen.has('garden')}
                />
                {plan.places.map(({ id, spill }) =>
                    spill ? (
                        <SpilledLight
                            key={id}
                            spill={spill}
                            lit={seen.get(id)?.light === 'on' && !smoke.has(id)}
                        />
                    ) : null,
                )}
                <Building
                    form={building}
                    beside={garage}
                />
                <DrawnDoor
                    door={door}
                    unlocked={doorUnlocked}
                />
                {plan.places.map(place => (
                    <DrawnPlace
                        key={place.id}
                        place={place}
                        garage={garage}
                        smoke={smoke.has(place.id)}
                        {...seen.get(place.id)}
                    />
                ))}
                <BeforeWindows form={building} />
            </svg>
        </DrawingStage>
    );
}
