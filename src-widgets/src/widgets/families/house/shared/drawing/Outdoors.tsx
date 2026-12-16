/**
 * The light outside as it is right now: the frame of a drawing under the sky of the house's location.
 *
 * @module widgets/families/house/shared/drawing/Outdoors
 * @remarks
 * The one part of the drawing that follows the time (ADR-0129): as the sun moves only the sky and the colours
 * change, what stands before it is not drawn again.
 */
import type { ReactElement, ReactNode } from 'react';

import { useNowReading } from '@/widgets/families/shared/now';
import { sunHeight } from '@/widgets/families/shared/sun';
import { useHouseLocation, type LocationConnection } from '../houseLocation';
import { dayPhaseOf } from './dayPhase';
import Drawing from './Drawing';
import Sky from './Sky';

/** Props of {@link Outdoors}. */
export interface OutdoorsProps {
    /** The host's connection. */
    readonly connection: LocationConnection;
    /** What stands under the sky. */
    readonly children: ReactNode;
}

/**
 * The sky of now and what stands before it.
 *
 * @param props - Component props, see {@link OutdoorsProps}.
 * @param props.connection - The host's connection.
 * @param props.children - What stands under the sky.
 * @returns The drawing.
 */
export default function Outdoors({ connection, children }: OutdoorsProps): ReactElement {
    const location = useHouseLocation(connection);
    // To half a degree: what the eye sees of the sun's way, some two minutes.
    const sun = useNowReading(now => (now && location ? Math.round(sunHeight(now.at, location) * 2) / 2 : undefined));
    const phase = dayPhaseOf(sun);
    return (
        <Drawing phase={phase}>
            <Sky
                phase={phase}
                sun={sun}
            />
            {children}
        </Drawing>
    );
}
