/**
 * What moves in the garden of a gerechnetes Bild: a mower that mows, and running water.
 *
 * @module widgets/families/house/shared/rendering/MovingGarden
 * @remarks
 * It lies over the picture and goes with it, so no picture is made for a movement. The mower is a picture of the workshop
 * (`Apart`) in the same light with its own shadow, once to the right and once to the left; the page drives it to and fro.
 * The water is fine enough to be drawn: drops in the light of the hour. Both move as they do in the drawing, come to rest
 * as they do there and are there without moving under `prefers-reduced-motion` (`Drawing`).
 *
 * A new picture goes on where the last one was: the movements count from the time the thing began, not from that of the
 * picture.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import type { DayPhase } from '../drawing/dayPhase';
import type { PlaceDescription } from '../drawing/pictureDescription';
import { path } from '../drawing/pathText';
import type { Rect } from '../drawing/places';
import type { WaterStatus } from '../waterStatus';
import { lyingIn } from './lyingIn';
import { drivingWay, gardenGround, type DrivingWay, type Spray } from './outdoorsInSpace';
import { seenAt, type Eye } from './pictureSpace';

/** The light in the drops. */
const DROPS: Readonly<Record<DayPhase, string>> = { day: '#f6fcff', evening: '#ffe9dc', night: '#b4d3f8' };

/** How clearly the water is seen by where it stands; none is there where it does not run. */
const WATER: Readonly<Partial<Record<WaterStatus['kind'], number>>> = {
    running: 1,
    opening: 0.45,
    closing: 0.45,
    unclear: 0.45,
};

/** The jets, all around: how far each goes to the side, and how far towards the eye, in shares of the reach. */
const JETS = Array.from({ length: 11 }, (_, index) => {
    const way = ((index + 0.3) / 11) * Math.PI * 2;
    const far = index % 3 ? 1 : 0.6;
    return [Math.cos(way) * far, Math.sin(way) * far, far] as const;
});

/** Drops of different sizes; together as long as the way the drawing moves them on in one round. */
const DRIPPING = '1.8 3.4 0.8 6';

/** How much of what lies on the ground towards the eye is seen as height. */
const FROM_ABOVE = 0.17;

/** The share of that where it waters no more than the bed it stands in: at its front, so little of it goes there. */
const WITHIN_BED = 0.3;

/** Seconds since a time, as the delay of an animation that began then. */
const goneSince = (began: number): CSSProperties => ({ animationDelay: `${(began - Date.now()) / 1000}s` });

/** A picture that is given as a blob. */
function BlobImage({ image }: { image: Blob }): ReactElement {
    const element = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const address = URL.createObjectURL(image);
        element.current?.setAttribute('src', address);
        return () => URL.revokeObjectURL(address);
    }, [image]);
    return (
        <img
            ref={element}
            alt=""
            draggable={false}
            style={{ display: 'block', width: '100%', height: '100%' }}
        />
    );
}

/** Props of {@link DrivingMower}. */
export interface DrivingMowerProps {
    readonly way: DrivingWay;
    /** The part of the plane the picture below shows. */
    readonly cutout: Rect;
    /** The mower, once in each direction. */
    readonly image: Blob;
    /** When it began to mow, by the clock of the page. */
    readonly began: number;
}

/**
 * A mower on its way.
 *
 * @param props - Component props, see {@link DrivingMowerProps}.
 * @param props.way - Where it drives.
 * @param props.way.at - Where it is in the middle of that.
 * @param props.way.reach - How far it goes.
 * @param props.cutout - What the picture below shows.
 * @param props.image - The mower.
 * @param props.began - When it began.
 * @returns The mower.
 */
export function DrivingMower({ way: { at, reach }, cutout, image, began }: DrivingMowerProps): ReactElement {
    const [since] = useState(() => goneSince(began));
    return (
        <div
            data-house-moving="mower"
            className="house-mower-drive"
            style={
                {
                    ...lyingIn(cutout, at),
                    overflow: 'hidden',
                    // Of its own width.
                    '--house-reach': `${(reach / at.width) * 100}%`,
                    ...since,
                } as CSSProperties
            }
        >
            <div
                className="house-mower-face"
                style={{ width: '200%', height: '100%', ...since }}
            >
                <BlobImage image={image} />
            </div>
        </div>
    );
}

/** Props of {@link Water}. */
export interface WaterProps {
    readonly eye: Eye;
    readonly spray: Spray;
    /** The part of the plane the picture below shows. */
    readonly cutout: Rect;
    readonly phase: DayPhase;
    readonly kind: WaterStatus['kind'];
    /** When it began to run, by the clock of the page. */
    readonly began: number;
}

/**
 * The water of a sprinkler.
 *
 * @param props - Component props, see {@link WaterProps}.
 * @param props.eye - Where the eye is.
 * @param props.spray - Where the water goes.
 * @param props.cutout - What the picture below shows.
 * @param props.phase - The time of day.
 * @param props.kind - Where the water stands.
 * @param props.began - When it began to run.
 * @returns The water; nothing where none is to be seen.
 */
export function Water({ eye, spray, cutout, phase, kind, began }: WaterProps): ReactElement | null {
    const [since] = useState(() => goneSince(began));
    const clear = WATER[kind];
    if (!clear) {
        return null;
    }
    const { at, head, reach, high, ground = 0 } = spray;
    const towards = (near: number): number => reach * near * FROM_ABOVE * (ground && near > 0 ? WITHIN_BED : 1);
    // From its head: as wide as it goes, as high as it rises, and a little beyond for the round ends.
    const [wide, above, below] = [reach + 6, high + 8, head + 14];
    const place = seenAt(eye, { x: at[0] - wide, y: -head - above, width: 2 * wide, height: above + below }, at[1]);
    const jets = JETS.map(([side, near, far]) => {
        const top = -high * (1.35 - far * 0.35) * 2 - head * 0.5;
        return path`M0 0Q${reach * side * 0.5} ${top} ${reach * side} ${head - ground + towards(near)}`;
    });
    const moves = kind === 'running' ? { className: 'house-water', style: since } : {};
    const color = DROPS[phase];
    return (
        <svg
            data-house-moving="water"
            viewBox={`${-wide} ${-above} ${2 * wide} ${above + below}`}
            preserveAspectRatio="none"
            style={{ ...lyingIn(cutout, place), opacity: clear }}
        >
            <path
                d={jets.join('')}
                fill="none"
                stroke={color}
                strokeWidth={0.6}
                opacity={0.3}
            />
            <path
                {...moves}
                d={jets.join('')}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeDasharray={DRIPPING}
                opacity={0.85}
            />
        </svg>
    );
}

/** Props of {@link MovingGarden}. */
export interface MovingGardenProps {
    readonly eye: Eye;
    /** The ground the garden takes in the drawing. */
    readonly area: Pick<Rect, 'x'>;
    /** What it shows in the picture below. */
    readonly shows: Omit<PlaceDescription, 'id'>;
    readonly phase: DayPhase;
    /** The mower; none where it does not mow. */
    readonly mower?: Blob;
    /** The part of the plane the picture below shows. */
    readonly cutout: Rect;
    /** When what moves began to, by the clock of the page. */
    readonly began: { readonly mower: number; readonly water: number };
}

/**
 * What moves in the garden beside a house.
 *
 * @param props - Component props, see {@link MovingGardenProps}.
 * @param props.eye - Where the eye is.
 * @param props.area - The ground of the garden.
 * @param props.shows - What the garden shows.
 * @param props.phase - The time of day.
 * @param props.mower - The picture of the mower.
 * @param props.cutout - What the picture below shows.
 * @param props.began - When it began to move.
 * @returns It; nothing where nothing does.
 */
export default function MovingGarden({
    eye,
    area,
    shows,
    phase,
    mower,
    cutout,
    began,
}: MovingGardenProps): ReactElement {
    const ground = gardenGround(eye, area);
    return (
        <>
            {shows.water ? (
                <Water
                    eye={eye}
                    spray={ground.sprinkler}
                    cutout={cutout}
                    phase={phase}
                    kind={shows.water}
                    began={began.water}
                />
            ) : null}
            {mower && shows.mower === 'mowing' ? (
                <DrivingMower
                    way={drivingWay(eye, ground)}
                    cutout={cutout}
                    image={mower}
                    began={began.mower}
                />
            ) : null}
        </>
    );
}
