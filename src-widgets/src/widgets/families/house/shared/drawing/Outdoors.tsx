/**
 * What it is like outside right now: the frame of a drawing under the sky of the house's location, with its light, its
 * season and its weather.
 *
 * @module widgets/families/house/shared/drawing/Outdoors
 * @remarks
 * The one part of the drawing that follows the time (ADR-0129): as the sun moves only the sky and the colours
 * change, what stands before it is not drawn again. Rain and snow fall before everything but what a drawing names as to
 * be read ({@link UnderTheSkyProps.front}). It can be held at night: then the season and the weather are still those of now.
 *
 * A picture that needs the light itself, to describe what is to be seen, asks for it ({@link useLightOutside}) and
 * stands {@link UnderTheSky}; it is worked out anew as the sun moves, so its parts are drawn for themselves.
 */
import type { ReactElement, ReactNode } from 'react';

import { useNowReading } from '@/widgets/families/shared/now';
import { sunHeight } from '@/widgets/families/shared/sun';
import { useHouseLocation, type LocationConnection } from '../houseLocation';
import type { HouseConnection } from '../houseWatch';
import { useOutside } from '../useOutside';
import { dayPhaseOf } from './dayPhase';
import Drawing from './Drawing';
import Fall from './Fall';
import type { LightOutside } from './outside';
import Sky from './Sky';

/**
 * The light outside right now.
 *
 * @param connection - The host's connection.
 * @param alwaysNight - Whether it is night whatever the hour.
 * @returns The phase of the day, the sun, the season and the weather.
 */
export function useLightOutside(connection: HouseConnection & LocationConnection, alwaysNight = false): LightOutside {
    const location = useHouseLocation(connection);
    const outside = useOutside(connection, location);
    // To half a degree: what the eye sees of the sun's way, some two minutes.
    const sun = useNowReading(now =>
        now && location && !alwaysNight ? Math.round(sunHeight(now.at, location) * 2) / 2 : undefined,
    );
    return { phase: alwaysNight ? 'night' : dayPhaseOf(sun), sun, outside };
}

/** What stands under the sky, and what lies before it. */
interface UnderTheSkyContent {
    /** What stands under the sky. */
    readonly children: ReactNode;
    /** What no rain and no snow falls before: the texts of the drawing. */
    readonly front?: ReactNode;
    /** Whether there is a sky to see; `false` where a wall fills the drawing. */
    readonly sky?: boolean;
}

/** Props of {@link UnderTheSky}. */
export interface UnderTheSkyProps extends UnderTheSkyContent {
    readonly light: LightOutside;
    /** Whether the moon of the night hangs in the sky; `false` leaves its place to the drawing. */
    readonly moon?: boolean;
}

/**
 * The sky in a light and what stands before it.
 *
 * @param props - Component props, see {@link UnderTheSkyProps}.
 * @param props.light - The light outside.
 * @param props.light.phase - The phase of the day.
 * @param props.light.sun - The height of the sun.
 * @param props.light.outside - The season and the weather.
 * @param props.children - What stands under the sky.
 * @param props.front - What nothing falls before.
 * @param props.sky - Whether there is a sky to see.
 * @param props.moon - Whether the moon of the night hangs there.
 * @returns The drawing.
 */
export function UnderTheSky({
    light: { phase, sun, outside },
    children,
    front,
    sky = true,
    moon = true,
}: UnderTheSkyProps): ReactElement {
    return (
        <Drawing
            phase={phase}
            outside={outside}
        >
            {sky ? (
                <Sky
                    phase={phase}
                    sun={sun}
                    moon={moon}
                />
            ) : null}
            {children}
            <Fall />
            {front}
        </Drawing>
    );
}

/** Props of {@link Outdoors}. */
export interface OutdoorsProps extends UnderTheSkyContent {
    /** The host's connection. */
    readonly connection: HouseConnection & LocationConnection;
    /** Whether it is night whatever the hour; its sky leaves the place of the moon to the drawing. */
    readonly alwaysNight?: boolean;
}

/**
 * The sky of now and what stands before it.
 *
 * @param props - Component props, see {@link OutdoorsProps}.
 * @param props.connection - The host's connection.
 * @param props.alwaysNight - Whether it is night whatever the hour.
 * @returns The drawing.
 */
export default function Outdoors({ connection, alwaysNight = false, ...content }: OutdoorsProps): ReactElement {
    return (
        <UnderTheSky
            light={useLightOutside(connection, alwaysNight)}
            moon={!alwaysNight}
            {...content}
        />
    );
}
