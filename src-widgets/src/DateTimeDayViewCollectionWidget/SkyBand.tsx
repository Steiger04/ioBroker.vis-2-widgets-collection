/**
 * The Himmelsband of the Tagesblick: the day as a strip of sky.
 *
 * @module DateTimeDayViewCollectionWidget/SkyBand
 */
import type { ReactElement } from 'react';

import { useDaySun } from '../lib/datetime/daySun';
import SkyStrip from '../lib/datetime/SkyStrip';
import { SKY_BAND } from './sunViews';

import type { SunDrawingProps } from './dayViewPart';

/**
 * The day from midnight to midnight in the colours of its sky, with the Jetzt-Marke.
 *
 * @param props - See {@link SunDrawingProps}.
 * @param props.scale - The Maßstab.
 * @param props.height - Its height in px.
 * @returns The band; its room alone without a time or a place.
 */
export default function SkyBand({ scale, height }: SunDrawingProps): ReactElement {
    const daySun = useDaySun();
    return (
        <SkyStrip
            day={daySun?.day}
            passed={daySun?.passed ?? 0}
            withoutPlace="room"
            height={height}
            scale={scale}
            measures={SKY_BAND}
        />
    );
}
