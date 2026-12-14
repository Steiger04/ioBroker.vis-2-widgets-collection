/**
 * The sky of the 24-hour ring: day, dusk and night at the Standort, between the neutral track and the Jetzt-Marke.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingSky
 * @remarks
 * It reads the sun of the widget each minute and hands its day on, so the band of the sky ({@link RingSkyBand}) is
 * drawn again only with a new day or place. Without a time, without a Standort and while one is awaited there is no
 * sky: the neutral track beneath stays (`RingFace`).
 */
import type { ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import RingSkyBand from './RingSkyBand';

/** Props of {@link RingSky}. */
export interface RingSkyProps {
    readonly diameter: number;
    readonly band: number;
    /** How far the Jetzt-Marke reaches beyond the band. */
    readonly reach: number;
}

/**
 * The sky, where there is a sun.
 *
 * @param props - See {@link RingSkyProps}.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far the Jetzt-Marke reaches beyond the band.
 * @returns The sky; nothing without a sun.
 */
export default function RingSky({ diameter, band, reach }: RingSkyProps): ReactElement | null {
    const daySun = useDaySun();
    if (!daySun) {
        return null;
    }
    return (
        <RingSkyBand
            day={daySun.day}
            zone={daySun.now.zone}
            diameter={diameter}
            band={band}
            reach={reach}
        />
    );
}
