/**
 * The Jetzt-Marke of the 24-hour ring: the sun in the light of its hour on the band, at night a small cool light, at
 * the time on the clock in the widget's zone.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/NowMark
 * @remarks
 * It reads „now“ by the minute and moves each minute; without a time there is none. Its two colours stand out from
 * whatever lies beneath (`widgets/families/datetime/shared/lightMark`). Without a sun it is the bright core alone.
 */
import { useId, type ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { lightMarkOf } from '@/widgets/families/datetime/shared/lightMark';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { angleOfMoment } from './ringAxis';

/** How far its light reaches, against its own radius. */
const HALO = 3.4;

/** Its light from its core outwards, as parts of its reach: falling off faster and faster slower, so no step shows. */
const LIGHT = [
    [0.28, 0.7],
    [0.38, 0.42],
    [0.5, 0.22],
    [0.65, 0.09],
    [0.82, 0.025],
    [1, 0],
] as const;

/** Props of {@link NowMark}. */
export interface NowMarkProps {
    readonly diameter: number;
    readonly band: number;
    /** How far it reaches beyond the band on both sides, and the width of its dark edge, in px. */
    readonly reach: number;
    readonly edge: number;
}

/**
 * The mark.
 *
 * @param props - See {@link NowMarkProps}.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far it reaches beyond the band.
 * @param props.edge - The width of its dark edge.
 * @returns The mark, as large as the ring; nothing without a time.
 */
export default function NowMark({ diameter, band, reach, edge }: NowMarkProps): ReactElement | null {
    const now = useNow('minute');
    const daySun = useDaySun();
    const id = useId();
    if (!now) {
        return null;
    }
    const middle = diameter / 2;
    const radius = band / 2 + reach;
    const mark = lightMarkOf(daySun?.height);

    return (
        <svg
            width={diameter}
            height={diameter}
            viewBox={`0 0 ${diameter} ${diameter}`}
            aria-hidden
            style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
        >
            <defs>
                <radialGradient id={`${id}light`}>
                    {LIGHT.map(([at, opacity]) => (
                        <stop
                            key={at}
                            offset={at}
                            stopColor={mark.light(opacity)}
                        />
                    ))}
                </radialGradient>
                <radialGradient id={`${id}core`}>
                    <stop
                        offset="0.35"
                        stopColor={mark.core}
                    />
                    <stop
                        offset="1"
                        stopColor={mark.rim}
                    />
                </radialGradient>
            </defs>
            <g
                data-datetime-now=""
                data-colors={`${mark.core} ${mark.edge}`}
                transform={`rotate(${angleOfMoment(now.at, now.zone)} ${middle} ${middle})`}
            >
                <circle
                    cx={middle}
                    cy={radius}
                    r={HALO * radius}
                    fill={`url(#${id}light)`}
                />
                <circle
                    cx={middle}
                    cy={radius}
                    r={radius}
                    fill={mark.edge}
                />
                <circle
                    cx={middle}
                    cy={radius}
                    r={radius - edge}
                    fill={`url(#${id}core)`}
                />
            </g>
        </svg>
    );
}
