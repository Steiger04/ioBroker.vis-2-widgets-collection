/**
 * What it is like outside right now: the frame of a drawing under the sky of the house's location, with its light, its
 * season and its weather.
 *
 * @module widgets/families/house/shared/drawing/Outdoors
 * @remarks
 * The one part of the drawing that follows the time (ADR-0129): as the sun moves only the sky and the colours
 * change, what stands before it is not drawn again. Rain and snow fall before everything but what a drawing names as to
 * be read ({@link OutdoorsProps.front}). It can be held at night: then the season and the weather are still those of now.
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
import Sky from './Sky';

/** Props of {@link Outdoors}. */
export interface OutdoorsProps {
    /** The host's connection. */
    readonly connection: HouseConnection & LocationConnection;
    /** What stands under the sky. */
    readonly children: ReactNode;
    /** What no rain and no snow falls before: the texts of the drawing. */
    readonly front?: ReactNode;
    /** Whether there is a sky to see; `false` where a wall fills the drawing. */
    readonly sky?: boolean;
    /** Whether it is night whatever the hour; its sky leaves the place of the moon to the drawing. */
    readonly alwaysNight?: boolean;
}

/**
 * The sky of now and what stands before it.
 *
 * @param props - Component props, see {@link OutdoorsProps}.
 * @param props.connection - The host's connection.
 * @param props.children - What stands under the sky.
 * @param props.front - What nothing falls before.
 * @param props.sky - Whether there is a sky to see.
 * @param props.alwaysNight - Whether it is night whatever the hour.
 * @returns The drawing.
 */
export default function Outdoors({
    connection,
    children,
    front,
    sky = true,
    alwaysNight = false,
}: OutdoorsProps): ReactElement {
    const location = useHouseLocation(connection);
    const outside = useOutside(connection, location);
    // To half a degree: what the eye sees of the sun's way, some two minutes.
    const sun = useNowReading(now =>
        now && location && !alwaysNight ? Math.round(sunHeight(now.at, location) * 2) / 2 : undefined,
    );
    const phase = alwaysNight ? 'night' : dayPhaseOf(sun);
    return (
        <Drawing
            phase={phase}
            outside={outside}
        >
            {sky ? (
                <Sky
                    phase={phase}
                    sun={sun}
                    moon={!alwaysNight}
                />
            ) : null}
            {children}
            <Fall />
            {front}
        </Drawing>
    );
}
